const assert = require('assert');
const marketHoursUtil = require('../utils/marketHoursUtil');
const cacheService = require('../services/cacheService');
const dataService = require('../services/dataService');
const liveMarketService = require('../services/liveMarketService');

async function runTests() {
  console.log('🧪 Starting Automated Market-Hours & Cache Suite...\n');

  // Test 1: Market Hours Utility
  console.log('--- TEST 1: Market Hours & IST Timing ---');
  const now = new Date();
  const ist = marketHoursUtil.getISTTime(now);
  console.log(`Current Time IST: ${ist.dateStr} ${ist.timeStr} (Day of week: ${ist.dayOfWeek})`);
  assert(typeof ist.hours === 'number' && ist.hours >= 0 && ist.hours <= 23, 'Valid IST hours');
  assert(typeof ist.minutes === 'number' && ist.minutes >= 0 && ist.minutes <= 59, 'Valid IST minutes');

  // Simulated Trading Hours Test: Monday 11:30 AM IST (UTC 06:00 AM)
  const mondayMarketOpenUTC = new Date(Date.UTC(2026, 10, 30, 6, 0, 0)); // 11:30 AM IST
  const isOpenMonday = marketHoursUtil.isMarketOpen(mondayMarketOpenUTC);
  console.log(`Monday 11:30 AM IST Market Open Check: ${isOpenMonday}`);
  assert.strictEqual(isOpenMonday, true, 'Market should be open on Monday 11:30 AM IST');

  // Simulated Sunday Test
  const sundayUTC = new Date(Date.UTC(2026, 10, 29, 6, 0, 0)); // Sunday
  const isOpenSunday = marketHoursUtil.isMarketOpen(sundayUTC);
  console.log(`Sunday Market Open Check: ${isOpenSunday}`);
  assert.strictEqual(isOpenSunday, false, 'Market must be closed on Sunday');

  // Simulated Republic Day Holiday Test
  const holidayUTC = new Date(Date.UTC(2026, 0, 26, 6, 0, 0)); // 2026-01-26
  const isOpenHoliday = marketHoursUtil.isMarketOpen(holidayUTC);
  console.log(`Republic Day 2026 Holiday Check: ${isOpenHoliday}`);
  assert.strictEqual(isOpenHoliday, false, 'Market must be closed on NSE official holiday');

  // TTL generation test
  const openTTL = marketHoursUtil.getOptimalTTL('OPTION_CHAIN', mondayMarketOpenUTC);
  const closedTTL = marketHoursUtil.getOptimalTTL('OPTION_CHAIN', sundayUTC);
  console.log(`Optimal TTL: Open=${openTTL}s, Closed=${closedTTL}s`);
  assert(openTTL < closedTTL, 'Open TTL should be tighter than closed TTL');
  console.log('✅ TEST 1 PASSED: Market Hours & IST Timing verified.\n');

  // Test 2: In-Memory TTL Cache
  console.log('--- TEST 2: In-Memory TTL Cache ---');
  cacheService.flush();
  cacheService.set('test:quote:RELIANCE', { price: 2950.50 }, 1); // 1 second TTL

  const hit1 = cacheService.get('test:quote:RELIANCE');
  assert(hit1 && hit1.price === 2950.50, 'Cache hit succeeded');

  const miss1 = cacheService.get('test:quote:NONEXISTENT');
  assert.strictEqual(miss1, null, 'Cache miss returns null');

  // Cache Wrap Test
  let fetchCounter = 0;
  const wrappedResult1 = await cacheService.wrap('test:wrappedKey', 10, async () => {
    fetchCounter++;
    return { data: 'computedValue' };
  });
  const wrappedResult2 = await cacheService.wrap('test:wrappedKey', 10, async () => {
    fetchCounter++;
    return { data: 'computedValue' };
  });
  assert.strictEqual(fetchCounter, 1, 'Wrapped fetch function called only once');
  assert.strictEqual(wrappedResult1.data, 'computedValue');
  assert.strictEqual(wrappedResult2.data, 'computedValue');

  // Pattern Deletion Test
  cacheService.set('chain:RELIANCE:2026-12-31', { data: 1 }, 60);
  cacheService.set('chain:TCS:2026-12-31', { data: 2 }, 60);
  cacheService.set('other:key', { data: 3 }, 60);
  const deletedCount = cacheService.delPattern('chain:*');
  console.log(`Pattern deleted count: ${deletedCount}`);
  assert.strictEqual(deletedCount, 2, 'Should delete 2 matching pattern keys');
  assert.strictEqual(cacheService.get('chain:RELIANCE:2026-12-31'), null);
  assert(cacheService.get('other:key') !== null, 'Non-matching key remains untouched');

  const stats = cacheService.getStats();
  console.log('Cache Stats Telemetry:', stats);
  assert(stats.hits > 0, 'Stats tracks hits');
  assert(stats.misses > 0, 'Stats tracks misses');
  console.log('✅ TEST 2 PASSED: TTL Cache logic and eviction verified.\n');

  // Test 3: Smart Non-Redundant Database Writes
  console.log('--- TEST 3: Smart Non-Redundant Database Writes ---');
  await dataService.initializeSeedData();

  const dummyQuote = {
    price: 3000.00,
    previousClose: 2980.00,
    change: 20.00,
    pChange: 0.67,
    open: 2990.00,
    high: 3010.00,
    low: 2975.00,
    volume: 5000000,
  };

  // First write: Should update
  const res1 = await dataService.updateStockPrice('RELIANCE', dummyQuote);
  console.log('First Quote Write Result:', res1);
  assert.strictEqual(res1.updated, true, 'First write should update database');

  // Identical second write: Should detect no change and SKIP database write
  const res2 = await dataService.updateStockPrice('RELIANCE', dummyQuote);
  console.log('Identical Second Quote Write Result:', res2);
  assert.strictEqual(res2.updated, false, 'Identical write should be skipped');
  assert.strictEqual(res2.reason, 'PRICE_VOLUME_UNCHANGED', 'Identical reason reported');

  const dbMetrics = dataService.getDbWriteMetrics();
  console.log('DB Write Telemetry:', dbMetrics);
  assert(dbMetrics.writesSkippedUnchanged >= 1, 'Writes skipped counter incremented');
  console.log('✅ TEST 3 PASSED: Non-redundant database write filtering verified.\n');

  // Test 4: Live Market Service Sync Summary
  console.log('--- TEST 4: Live Market Service & Summary Telemetry ---');
  const summary = liveMarketService.getMarketSyncSummary(dataService);
  console.log('Market Sync Summary:', {
    marketStatus: summary.marketStatus.session,
    currentTimeIST: summary.marketStatus.currentTimeIST,
    cacheActiveKeys: summary.cache.activeKeysCount,
    hitRatioPct: summary.cache.hitRatioPct,
    dbSavedRatio: summary.dbWrites?.savedWritesRatioPct,
  });

  assert(summary.marketStatus && summary.scheduler && summary.cache, 'Telemetry structure valid');
  console.log('✅ TEST 4 PASSED: Sync summary telemetry verified.\n');

  console.log('🎉 ALL AUTOMATED TESTS COMPLETED SUCCESSFULLY!');
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
