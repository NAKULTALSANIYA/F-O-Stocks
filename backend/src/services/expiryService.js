const mongoose = require('mongoose');
const FOContract = require('../models/FOContract');
const Stock = require('../models/Stock');
const DataSyncLog = require('../models/DataSyncLog');
const { getDbStatus } = require('../config/db');
const fnoUniverse = require('../utils/fnoUniverseData');

/**
 * Service to manage NSE F&O Monthly Expiries and MongoDB TTL Lifecycle.
 * Automatically rotates expired monthly expiries and ensures TTL index
 * purges contracts once 15:30:00 IST of the expiry date has passed.
 */
class ExpiryService {
  /**
   * Helper to calculate the last Thursday of any given month/year
   */
  getLastThursdayOfMonth(year, monthIndex) {
    // Start at the last day of the month
    const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0, 10, 0, 0)); // 10:00 UTC = 15:30 IST
    const dayOfWeek = lastDay.getUTCDay(); // 0 = Sun, 4 = Thu
    const diff = (dayOfWeek >= 4) ? (dayOfWeek - 4) : (dayOfWeek + 3);
    const lastThursday = new Date(lastDay);
    lastThursday.setUTCDate(lastDay.getUTCDate() - diff);
    return lastThursday;
  }

  /**
   * Format Date to YYYY-MM-DD
   */
  formatDateStr(d) {
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  /**
   * Convert YYYY-MM-DD into exact BSON Date representing 15:30:00 IST
   */
  getExpiryDateObject(expiryDateStr) {
    // 15:30 IST is 10:00 UTC
    return new Date(`${expiryDateStr}T15:30:00+05:30`);
  }

  /**
   * Computes the 3 active monthly expiries (Near Month, Next Month, Far Month)
   * relative to a given reference date (defaults to now).
   */
  computeActiveExpiries(refDate = new Date()) {
    const expiries = [];
    let curYear = refDate.getFullYear();
    let curMonth = refDate.getMonth();

    // Check if current month's last Thursday has already passed (after 15:30 IST)
    const currentMonthLastThu = this.getLastThursdayOfMonth(curYear, curMonth);
    const isCurrentExpired = refDate.getTime() >= currentMonthLastThu.getTime();

    // If current month has passed, start from next month
    let startOffset = isCurrentExpired ? 1 : 0;

    for (let i = 0; i < 3; i++) {
      const targetMonthIndex = curMonth + startOffset + i;
      const targetYear = curYear + Math.floor(targetMonthIndex / 12);
      const targetMonth = targetMonthIndex % 12;
      const lastThu = this.getLastThursdayOfMonth(targetYear, targetMonth);
      expiries.push(this.formatDateStr(lastThu));
    }

    return expiries;
  }

  /**
   * Ensure native MongoDB TTL index is present on FOContract collection
   */
  async ensureTTLIndex() {
    const isConnected = mongoose.connection.readyState === 1 || getDbStatus().isConnected;
    if (!isConnected) return false;

    try {
      const collection = mongoose.connection.collection('focontracts');
      const indexes = await collection.indexes();
      const existingTTL = indexes.find(idx => idx.name === 'expiresAt_1');

      if (existingTTL && existingTTL.expireAfterSeconds === 0) {
        // TTL index already correctly configured
        return true;
      }

      if (existingTTL && existingTTL.expireAfterSeconds !== 0) {
        console.log('[ExpiryService] Dropping non-TTL expiresAt_1 index to apply TTL expireAfterSeconds: 0...');
        await collection.dropIndex('expiresAt_1');
      }

      console.log('[ExpiryService] Creating MongoDB TTL index on FOContract ({ expiresAt: 1 }, { expireAfterSeconds: 0 })...');
      await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
      console.log('[ExpiryService] Native MongoDB TTL index verified & active.');
      return true;
    } catch (err) {
      console.error('[ExpiryService] Error configuring TTL index:', err.message);
      return false;
    }
  }

  /**
   * Checks current active expiries, identifies expired monthly contracts,
   * purges expired records, advances active expiries forward, and updates DB & memory.
   */
  async checkAndRotateExpiries(force = false) {
    const startTime = new Date();
    const activeExpiries = this.computeActiveExpiries(startTime);
    let rotationOccurred = false;
    let purgedContracts = 0;
    let updatedStocksCount = 0;

    console.log(`[ExpiryService] Verifying active F&O expiries. Target: ${activeExpiries.join(', ')}`);

    // 1. Update in-memory reference
    if (fnoUniverse && fnoUniverse.EXPIRIES) {
      if (fnoUniverse.EXPIRIES.join(',') !== activeExpiries.join(',')) {
        console.log(`[ExpiryService] In-memory expiries updating from [${fnoUniverse.EXPIRIES.join(', ')}] to [${activeExpiries.join(', ')}]`);
        fnoUniverse.EXPIRIES.length = 0;
        fnoUniverse.EXPIRIES.push(...activeExpiries);
        rotationOccurred = true;
      }
    }

    const isConnected = mongoose.connection.readyState === 1 || getDbStatus().isConnected;
    if (!isConnected) {
      return {
        activeExpiries,
        rotationOccurred,
        purgedContracts: 0,
        dbUpdated: false,
      };
    }

    try {
      // 2. Ensure TTL index exists in MongoDB Atlas
      await this.ensureTTLIndex();

      // 3. Purge any contracts where expiresAt <= now (immediate proactive sweep)
      const deleteResult = await FOContract.deleteMany({
        expiresAt: { $lte: startTime },
      });
      purgedContracts = deleteResult.deletedCount || 0;
      if (purgedContracts > 0) {
        console.log(`[ExpiryService] Proactively purged ${purgedContracts} expired FOContracts from MongoDB.`);
        rotationOccurred = true;
      }

      // 4. Check if any stock has stale/expired availableExpiries
      const sampleStock = await Stock.findOne({}, { availableExpiries: 1 });
      const currentDbExpiries = sampleStock && sampleStock.availableExpiries ? sampleStock.availableExpiries : [];
      const needsDbUpdate = force || (currentDbExpiries.join(',') !== activeExpiries.join(','));

      if (needsDbUpdate) {
        console.log(`[ExpiryService] Rotating availableExpiries across all eligible F&O stocks in MongoDB Atlas...`);
        const updateResult = await Stock.updateMany(
          {},
          {
            $set: {
              availableExpiries: activeExpiries,
              lastUpdated: new Date(),
            },
          }
        );
        updatedStocksCount = updateResult.modifiedCount || 0;
        console.log(`[ExpiryService] Successfully updated ${updatedStocksCount} stocks to new expiries: ${activeExpiries.join(', ')}`);
        rotationOccurred = true;

        // Log to DataSyncLog
        await DataSyncLog.create({
          jobName: 'EXPIRY_AUTO_ROTATION',
          provider: 'NSE_DERIVATIVES_CALENDAR',
          startTime,
          completionTime: new Date(),
          durationMs: Date.now() - startTime.getTime(),
          recordsFetched: activeExpiries.length,
          recordsUpdated: updatedStocksCount,
          status: 'SUCCESS',
          details: `Rotated to near: ${activeExpiries[0]}, next: ${activeExpiries[1]}, far: ${activeExpiries[2]}. Purged ${purgedContracts} expired contracts.`,
          executedBy: 'EXPIRY_SERVICE',
        });
      }

      return {
        activeExpiries,
        rotationOccurred,
        purgedContracts,
        updatedStocksCount,
        dbUpdated: true,
      };
    } catch (err) {
      console.error('[ExpiryService] Error in checkAndRotateExpiries:', err.message);
      return {
        activeExpiries,
        rotationOccurred: false,
        error: err.message,
      };
    }
  }

  /**
   * Real-time Expiry Status Snapshot for API & Frontend
   */
  async getExpiryStatus() {
    const now = new Date();
    const activeExpiries = this.computeActiveExpiries(now);
    const nearMonthExpiry = activeExpiries[0];
    const nearMonthDate = this.getExpiryDateObject(nearMonthExpiry);

    const msRemaining = Math.max(0, nearMonthDate.getTime() - now.getTime());
    const daysRemaining = Math.floor(msRemaining / (1000 * 60 * 60 * 24));
    const hoursRemaining = Math.floor((msRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    let totalContractsInDb = 0;
    let ttlActive = false;

    const isConnected = mongoose.connection.readyState === 1 || getDbStatus().isConnected;
    if (isConnected) {
      try {
        totalContractsInDb = await FOContract.countDocuments();
        const indexes = await mongoose.connection.collection('focontracts').indexes();
        ttlActive = indexes.some(idx => idx.name === 'expiresAt_1' && idx.expireAfterSeconds === 0);
      } catch (err) {
        // fallback
      }
    }

    return {
      activeExpiries,
      nearMonthExpiry,
      nearMonthExpiresAt: nearMonthDate.toISOString(),
      daysRemaining,
      hoursRemaining,
      isNearMonthExpired: msRemaining === 0,
      ttlIndexActive: ttlActive,
      ttlMechanism: 'Native MongoDB TTL Index (expiresAt_1: 0s)',
      autoPurgePolicy: 'All expired option contracts are automatically deleted from MongoDB at 15:30:00 IST on expiry day',
      totalContractsInDb,
      serverTime: now.toISOString(),
    };
  }
}

module.exports = new ExpiryService();
