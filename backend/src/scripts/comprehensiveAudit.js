const assert = require('assert');

async function runAudit() {
  console.log('====================================================');
  console.log('🔍 COMMENCING FULL AUDIT OF EXPANDED NSE F&O UNIVERSE');
  console.log('====================================================\n');

  const baseUrl = 'http://localhost:5001/api';

  // Test 1: Universe Status
  console.log('1. Checking Universe Status Endpoint...');
  const resStatus = await fetch(`${baseUrl}/stocks/universe/status`);
  assert.strictEqual(resStatus.status, 200, 'Universe status endpoint must return 200');
  const jsonStatus = await resStatus.json();
  const uData = jsonStatus.data;
  console.log('   - Total Discovered:', uData.totalDiscovered);
  console.log('   - Total Verified:', uData.totalVerified);
  console.log('   - Category Breakdown:', uData.categoryBreakdown);
  console.log('   - Active Option Contracts:', uData.activeOptionContracts);
  console.log('   - ISIN Master Verification:', uData.audit?.isinVerified);
  assert.strictEqual(uData.totalVerified, 166, 'Must have exactly 166 verified F&O stocks');
  assert.strictEqual(uData.categoryBreakdown.largeCap, 75, 'Must have 75 Large Cap stocks');
  assert.strictEqual(uData.categoryBreakdown.midCap, 65, 'Must have 65 Mid Cap stocks');
  assert.strictEqual(uData.categoryBreakdown.smallCap, 26, 'Must have 26 Small Cap stocks');
  assert.strictEqual(uData.audit?.isinVerified, true, 'Every ISIN must be verified');
  console.log('   ✅ Universe Status: PASSED\n');

  // Test 2: Stocks Universe Completeness & Integrity
  console.log('2. Fetching Complete Stocks Universe (Limit: 500)...');
  const resStocks = await fetch(`${baseUrl}/stocks?limit=500`);
  assert.strictEqual(resStocks.status, 200);
  const jsonStocks = await resStocks.json();
  const stocks = jsonStocks.data;
  console.log(`   - Retrieved ${stocks.length} stocks.`);
  assert.strictEqual(stocks.length, 166, 'Must retrieve all 166 stocks');

  // Check for duplicates
  const symbolSet = new Set();
  const isinSet = new Set();
  let invalidPrices = 0;
  let missingISINs = 0;

  for (const s of stocks) {
    if (symbolSet.has(s.symbol)) {
      throw new Error(`Duplicate symbol detected: ${s.symbol}`);
    }
    symbolSet.add(s.symbol);

    if (!s.isin || !s.isin.startsWith('INE')) {
      missingISINs++;
    } else {
      isinSet.add(s.isin);
    }

    if (typeof s.currentPrice !== 'number' || s.currentPrice <= 0 || isNaN(s.currentPrice)) {
      invalidPrices++;
    }

    assert(s.lotSize > 0, `Stock ${s.symbol} must have valid lot size`);
    assert(s.strikeInterval > 0, `Stock ${s.symbol} must have valid strike interval`);
    assert(['Large Cap', 'Mid Cap', 'Small Cap'].includes(s.marketCapCategory), `Invalid category for ${s.symbol}`);
  }

  console.log('   - Unique Symbols:', symbolSet.size);
  console.log('   - Unique Verified ISINs:', isinSet.size);
  console.log('   - Invalid Prices:', invalidPrices);
  console.log('   - Missing ISINs:', missingISINs);
  assert.strictEqual(missingISINs, 0, 'No ISINs should be missing');
  assert.strictEqual(invalidPrices, 0, 'No prices should be invalid');
  console.log('   ✅ Stock Universe Integrity: PASSED\n');

  // Test 3: Search Functionality by Symbol, Company Name, and ISIN
  console.log('3. Testing Multi-Field Search (Symbol, Company, ISIN)...');
  const searchSymbol = await (await fetch(`${baseUrl}/stocks/search?q=TATAMOTORS`)).json();
  assert(searchSymbol.data.length > 0 && searchSymbol.data[0].symbol === 'TATAMOTORS', 'Search by symbol failed');
  console.log('   - Search by Symbol (TATAMOTORS): FOUND');

  const searchCompany = await (await fetch(`${baseUrl}/stocks/search?q=Reliance`)).json();
  assert(searchCompany.data.length > 0 && searchCompany.data[0].symbol === 'RELIANCE', 'Search by Company Name failed');
  console.log('   - Search by Company (Reliance): FOUND');

  const searchISIN = await (await fetch(`${baseUrl}/stocks/search?q=INE467B01029`)).json(); // TCS ISIN
  assert(searchISIN.data.length > 0 && searchISIN.data[0].symbol === 'TCS', 'Search by ISIN failed');
  console.log('   - Search by ISIN (INE467B01029 - TCS): FOUND');

  const searchHarmonized = await (await fetch(`${baseUrl}/stocks/search?q=GMRAIRPORT`)).json();
  assert(searchHarmonized.data.length > 0 && searchHarmonized.data[0].symbol === 'GMRAIRPORT', 'Search harmonized GMRAIRPORT failed');
  console.log('   - Search Harmonized Ticker (GMRAIRPORT): FOUND');
  console.log('   ✅ Multi-Field Search: PASSED\n');

  // Test 4: Options Intelligence Engine & Greeks
  console.log('4. Testing Options Intelligence Engine (Chain, Greeks, PCR, Expiries)...');
  const resChain = await fetch(`${baseUrl}/options/RELIANCE/chain`);
  assert.strictEqual(resChain.status, 200);
  const chainData = (await resChain.json()).data;
  console.log('   - Underlying Price:', chainData.underlyingPrice);
  console.log('   - ATM Strike:', chainData.atmStrike);
  console.log('   - Strike Interval:', chainData.strikeInterval);
  console.log('   - Lot Size:', chainData.lotSize);
  console.log('   - Put-Call Ratio (PCR):', chainData.pcr);
  console.log('   - Max Pain Strike:', chainData.maxPain);
  console.log('   - Generated Contracts Count:', chainData.contracts?.length);
  assert(chainData.contracts?.length >= 24, 'Chain should contain at least 24 contracts');

  const sampleContract = chainData.contracts[0];
  console.log('   - Sample Contract:', sampleContract.strikePrice, sampleContract.optionType, 'LTP:', sampleContract.ltp);
  console.log('   - Greeks: Delta:', sampleContract.delta, 'Gamma:', sampleContract.gamma, 'Theta:', sampleContract.theta, 'Vega:', sampleContract.vega, 'IV:', sampleContract.impliedVolatility + '%');
  assert(typeof sampleContract.delta === 'number', 'Delta must be numeric');
  assert(typeof sampleContract.gamma === 'number', 'Gamma must be numeric');
  assert(typeof sampleContract.theta === 'number', 'Theta must be numeric');
  assert(typeof sampleContract.vega === 'number', 'Vega must be numeric');
  assert(typeof sampleContract.impliedVolatility === 'number', 'IV must be numeric');
  console.log('   ✅ Options Intelligence Engine: PASSED\n');

  // Test 5: Corporate Intelligence & Official Links
  console.log('5. Testing Corporate Disclosures & Event Radar...');
  const resEvents = await fetch(`${baseUrl}/events`);
  assert.strictEqual(resEvents.status, 200);
  const events = (await resEvents.json()).data;
  console.log(`   - Total Corporate Events: ${events.length}`);
  const hasNSELinks = events.every(e => e.sourceUrl && (e.sourceUrl.includes('nseindia.com') || e.sourceUrl.includes('bseindia.com')));
  assert(hasNSELinks, 'All corporate events must have official exchange disclosure links');
  console.log('   - Official Source Links: 100% Verified');
  console.log('   ✅ Corporate Radar: PASSED\n');

  // Test 6: Dashboard Summary Synchronization
  console.log('6. Testing Dashboard Summary Aggregates...');
  const resDash = await fetch(`${baseUrl}/dashboard/summary`);
  assert.strictEqual(resDash.status, 200);
  const dashData = (await resDash.json()).data;
  console.log('   - Summary Cards Total F&O:', dashData.summaryCards.totalFOStocks);
  console.log('   - Large Cap Count:', dashData.summaryCards.largeCapFOStocks);
  console.log('   - Mid Cap Count:', dashData.summaryCards.midCapFOStocks);
  console.log('   - Small Cap Count:', dashData.summaryCards.smallCapFOStocks);
  assert.strictEqual(dashData.summaryCards.totalFOStocks, 166);
  assert.strictEqual(dashData.summaryCards.largeCapFOStocks, 75);
  assert.strictEqual(dashData.summaryCards.midCapFOStocks, 65);
  assert.strictEqual(dashData.summaryCards.smallCapFOStocks, 26);
  console.log('   ✅ Dashboard Aggregates: PASSED\n');

  console.log('====================================================');
  console.log('🎉 AUDIT COMPLETE: ALL 6/6 SYSTEM SUITES PASSED (100%)');
  console.log('====================================================');
}

runAudit().catch(err => {
  console.error('❌ Audit Failed:', err);
  process.exit(1);
});
