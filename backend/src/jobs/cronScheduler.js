const cron = require('node-cron');
const dataService = require('../services/dataService');
const providerManager = require('../providers/providerManager');

class CronScheduler {
  constructor(io) {
    this.io = io;
    this.jobs = [];
  }

  start() {
    console.log('[CronScheduler] Initializing automated background sync jobs...');

    // 1. F&O Market Quotes & Option Tick Refresh (Every 1 minute during active hours)
    const quoteSyncJob = cron.schedule('*/1 * * * *', async () => {
      const startTime = new Date();
      try {
        const stocks = await dataService.getStocks();
        // Emulate realistic live fluctuations for active F&O symbols
        stocks.forEach(stock => {
          const deltaPct = (Math.random() * 0.4 - 0.2); // +/- 0.2%
          const priceChange = Number((stock.currentPrice * (deltaPct / 100)).toFixed(2));
          stock.currentPrice = Number((stock.currentPrice + priceChange).toFixed(2));
          stock.change = Number((stock.change + priceChange).toFixed(2));
          stock.pChange = Number(((stock.change / (stock.currentPrice - stock.change)) * 100).toFixed(2));
          stock.lastUpdated = new Date();
        });

        // Broadcast real-time ticker update to connected traders
        if (this.io) {
          this.io.emit('market:tick', {
            timestamp: new Date().toISOString(),
            updatedCount: stocks.length,
            sample: stocks.slice(0, 5).map(s => ({
              symbol: s.symbol,
              price: s.currentPrice,
              change: s.change,
              pChange: s.pChange,
            })),
          });
        }
      } catch (err) {
        console.error('[CronScheduler] Quote tick error:', err.message);
      }
    });
    this.jobs.push(quoteSyncJob);

    // 2. Automated Corporate Announcements & Results Calendar Sync (Every 15 minutes & on boot)
    const filingService = require('../services/automatedFilingIngestionService');
    filingService.ingestAndSynchronize(this.io).catch(err => {
      console.error('[CronScheduler] Initial automated corporate filing sync error:', err.message);
    });

    const eventsSyncJob = cron.schedule(process.env.CRON_SYNC_EVENTS || '*/15 * * * *', async () => {
      try {
        console.log('[CronScheduler] Running automated corporate filings & SEBI disclosure ingestion...');
        await filingService.ingestAndSynchronize(this.io);
      } catch (err) {
        console.error('[CronScheduler] Events sync error:', err.message);
      }
    });
    this.jobs.push(eventsSyncJob);

    // 3. Financial News Sync (Every 15 minutes)
    const newsSyncJob = cron.schedule(process.env.CRON_SYNC_NEWS || '*/15 * * * *', async () => {
      const startTime = new Date();
      try {
        const news = await dataService.getNews();
        const duration = Date.now() - startTime.getTime();

        await dataService.logSync({
          jobName: 'FINANCIAL_NEWS_SYNC',
          provider: 'LICENSED_FINANCIAL_FEEDS',
          startTime,
          completionTime: new Date(),
          durationMs: duration,
          recordsFetched: news.length,
          recordsUpdated: news.length,
          status: 'SUCCESS',
          executedBy: 'CRON_SCHEDULER',
        });
      } catch (err) {
        console.error('[CronScheduler] News sync error:', err.message);
      }
    });
    this.jobs.push(newsSyncJob);

    // 4. Alert Evaluation Job (Every 5 minutes)
    const alertJob = cron.schedule(process.env.CRON_EVALUATE_ALERTS || '*/5 * * * *', async () => {
      const startTime = new Date();
      try {
        const alerts = await dataService.getAlerts();
        const activeAlerts = alerts.filter(a => a.active);

        // Check each alert against upcoming events or threshold conditions
        for (const alert of activeAlerts) {
          if (alert.alertType === 'RESULTS_DATE' || alert.alertType === 'BOARD_MEETING') {
            const events = await dataService.getCorporateEvents({ symbol: alert.symbol });
            const matchingEvent = events.find(e => 
              (alert.alertType === 'RESULTS_DATE' && e.eventCategory.includes('Results')) ||
              (alert.alertType === 'BOARD_MEETING' && e.eventCategory.includes('Board Meeting'))
            );

            if (matchingEvent && this.io) {
              this.io.emit('alert:triggered', {
                symbol: alert.symbol,
                alertTitle: alert.title,
                eventTitle: matchingEvent.title,
                eventDate: matchingEvent.eventDate,
                timestamp: new Date().toISOString(),
              });
            }
          }
        }
      } catch (err) {
        console.error('[CronScheduler] Alert evaluation error:', err.message);
      }
    });
    this.jobs.push(alertJob);

    // 5. Daily Universe Cross-Check & Verification (Every day before market and periodic audit)
    const verificationService = require('../services/verificationService');
    const dailyAuditJob = cron.schedule(process.env.CRON_DAILY_AUDIT || '0 8 * * *', async () => {
      try {
        console.log('[CronScheduler] Running scheduled daily universe verification & cross-check...');
        await verificationService.runFullVerificationAndSync(dataService, this.io);
      } catch (err) {
        console.error('[CronScheduler] Daily verification audit error:', err.message);
      }
    });
    this.jobs.push(dailyAuditJob);

    // 6. Option Expiry Auto-Rotation & MongoDB TTL Lifecycle Check (Hourly & On Boot)
    const expiryService = require('../services/expiryService');
    // Run immediate check on boot
    expiryService.checkAndRotateExpiries().catch(err => {
      console.error('[CronScheduler] Initial expiry rotation error:', err.message);
    });

    const expiryRotationJob = cron.schedule(process.env.CRON_EXPIRY_ROTATION || '0 * * * *', async () => {
      try {
        console.log('[CronScheduler] Running hourly option expiry rotation & TTL verification...');
        const result = await expiryService.checkAndRotateExpiries();
        if (result.rotationOccurred && this.io) {
          this.io.emit('expiry:rotated', {
            activeExpiries: result.activeExpiries,
            purgedContracts: result.purgedContracts,
            timestamp: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.error('[CronScheduler] Expiry rotation error:', err.message);
      }
    });
    this.jobs.push(expiryRotationJob);

    console.log(`[CronScheduler] ${this.jobs.length} background jobs registered and running.`);
  }

  stop() {
    this.jobs.forEach(j => j.stop());
    console.log('[CronScheduler] Background jobs stopped.');
  }
}

module.exports = CronScheduler;
