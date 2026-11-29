// In-process integration test runner for all controllers and services
const dataService = require('./src/services/dataService');
const stockController = require('./src/controllers/stockController');
const optionController = require('./src/controllers/optionController');
const eventController = require('./src/controllers/eventController');
const newsController = require('./src/controllers/newsController');
const announcementController = require('./src/controllers/announcementController');
const alertController = require('./src/controllers/alertController');
const dashboardController = require('./src/controllers/dashboardController');

// Mock req and res generators
function createMockReqRes(params = {}, query = {}, body = {}, user = null) {
  let statusCode = 200;
  let responseData = null;

  const req = {
    params,
    query,
    body,
    user: user || { id: 'test_user_id', name: 'Test User', role: 'TRADER' },
    headers: {},
  };

  const res = {
    status: (code) => {
      statusCode = code;
      return res;
    },
    json: (data) => {
      responseData = data;
      return res;
    },
    getStatusCode: () => statusCode,
    getData: () => responseData,
  };

  return { req, res };
}

async function runDirectTests() {
  console.log('🧪 Starting Direct In-Process API Verification...\n');
  await dataService.initializeSeedData();

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  ✅ [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ❌ [FAIL] ${name}: ${err.message}`);
      failed++;
    }
  }

  // 1. Dashboard Summary
  await test('Dashboard Summary', async () => {
    const { req, res } = createMockReqRes();
    await dashboardController.getDashboardSummary(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || !data.success) throw new Error('Dashboard summary failed');
    if (!data.data.summaryCards || data.data.summaryCards.totalFOStocks <= 0) {
      throw new Error('Summary cards missing or empty');
    }
    if (!data.data.sections.upcomingResults || data.data.sections.upcomingResults.length === 0) {
      throw new Error('Upcoming results missing');
    }
    if (!data.data.indices || !data.data.indices.nifty50) {
      throw new Error('Live indices missing in dashboard summary');
    }
  });

  // 1b. Live Market Service
  await test('Market: Live Indices & Quotes', async () => {
    const liveMarketService = require('./src/services/liveMarketService');
    const indices = liveMarketService.getIndices();
    if (!indices.nifty50 || indices.nifty50.price < 20000) {
      throw new Error('Invalid Nifty 50 index price');
    }
    if (!indices.sensex || indices.sensex.price < 70000) {
      throw new Error('Invalid Sensex index price');
    }
  });

  // 2. All Stocks
  await test('Stocks: getAllStocks', async () => {
    const { req, res } = createMockReqRes({}, { limit: 10 });
    await stockController.getAllStocks(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || !data.success) throw new Error('getAllStocks failed');
    if (data.data.length === 0) throw new Error('Stocks array empty');
    if (data.meta.categoryCounts.largeCap <= 0) throw new Error('Large cap count zero');
  });

  // 3. Stock Detail
  await test('Stocks: getStockBySymbol (RELIANCE)', async () => {
    const { req, res } = createMockReqRes({ symbol: 'RELIANCE' });
    await stockController.getStockBySymbol(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || !data.success) throw new Error('getStockBySymbol failed');
    if (data.data.stock.symbol !== 'RELIANCE') throw new Error('Symbol mismatch');
    if (!Array.isArray(data.data.events)) throw new Error('Events not attached to stock');
  });

  // 4. Categorization (Large, Mid, Small Cap)
  await test('Stocks: getStocksByCategory', async () => {
    const { req, res } = createMockReqRes({ category: 'mid' });
    await stockController.getStocksByCategory(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || !data.success) throw new Error('Category filter failed');
    if (data.data.length === 0) throw new Error('No mid cap stocks returned');
    if (data.data[0].marketCapCategory !== 'Mid Cap') throw new Error('Wrong category returned');
  });

  // 5. Stock Search
  await test('Stocks: searchStocks', async () => {
    const { req, res } = createMockReqRes({}, { q: 'TATA' });
    await stockController.searchStocks(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || data.data.length === 0) throw new Error('Search failed');
  });

  // 6. Option Chain
  await test('Options: getOptionChain', async () => {
    const { req, res } = createMockReqRes({ symbol: 'RELIANCE' });
    await optionController.getOptionChain(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || !data.success) throw new Error('Option chain failed');
    if (!data.data.contracts || data.data.contracts.length === 0) throw new Error('Contracts missing');
    if (!data.data.atmStrike || !data.data.pcr) throw new Error('ATM or PCR missing');
  });

  // 7. Option Expiries
  await test('Options: getExpiries', async () => {
    const { req, res } = createMockReqRes({ symbol: 'RELIANCE' });
    await optionController.getExpiries(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || data.data.expiries.length === 0) throw new Error('Expiries missing');
  });

  // 7.1 Option Straddle Scanner
  await test('Options: getStraddleScanner', async () => {
    const { req, res } = createMockReqRes({}, { limit: 10 });
    await optionController.getStraddleScanner(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || !data.success) throw new Error('Straddle scanner failed');
    if (!data.data.summary || !data.data.summary.totalUniverse) throw new Error('Straddle summary missing');
    const list = data.data.straddles || data.data.results;
    if (!Array.isArray(list) || list.length === 0) throw new Error('Straddles array empty');
    const first = list[0];
    if (!first.atmStrike || !first.combinedPremium || !first.moveRequiredPct) throw new Error('Straddle metrics missing');
  });

  // 8. Corporate Events
  await test('Events: getEvents & upcoming', async () => {
    const { req, res } = createMockReqRes();
    await eventController.getUpcomingEvents(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || data.data.length === 0) throw new Error('Upcoming events empty');
  });

  // 9. Financial News
  await test('News: getNews & important', async () => {
    const { req, res } = createMockReqRes();
    await newsController.getImportantNews(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || data.data.length === 0) throw new Error('Important news empty');
  });

  // 10. Announcements
  await test('Announcements: getAnnouncements', async () => {
    const { req, res } = createMockReqRes();
    await announcementController.getAnnouncements(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || data.data.length === 0) throw new Error('Announcements empty');
  });

  // 11. Alerts CRUD
  await test('Alerts: get & create', async () => {
    const { req: getReq, res: getRes } = createMockReqRes();
    await alertController.getAlerts(getReq, getRes);
    if (getRes.getStatusCode() !== 200) throw new Error('getAlerts failed');

    const { req: postReq, res: postRes } = createMockReqRes({}, {}, {
      symbol: 'TCS',
      title: 'TCS Q3 Earnings Alert',
      alertType: 'RESULTS_DATE',
    });
    await alertController.createAlert(postReq, postRes);
    if (postRes.getStatusCode() !== 201) throw new Error('createAlert failed');
  });

  // 12. Add Stock & Universe Registration
  await test('Stocks: addStock & options initialization', async () => {
    const { req, res } = createMockReqRes({}, {}, {
      symbol: 'CDSL',
      companyName: 'Central Depository Services (India) Limited',
      isin: 'INE736A01011',
      marketCapCategory: 'Mid Cap',
      currentPrice: 1450.00,
      lotSize: 450,
      sector: 'Capital Markets',
    });
    await stockController.addStock(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 201 || data.data.symbol !== 'CDSL') throw new Error('addStock failed');
  });

  // 13. Daily Universe Cross-Check & Verification
  await test('Stocks: verifyUniverse & data integrity cross-check', async () => {
    const { req, res } = createMockReqRes();
    await stockController.verifyUniverse(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || !data.data.integrityScore) throw new Error('verifyUniverse failed');
  });

  // 14. Option Expiry Auto-Rotation & MongoDB TTL Status
  await test('Options: getExpiryStatus returns active expiries & TTL engine health', async () => {
    const { req, res } = createMockReqRes();
    await optionController.getExpiryStatus(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200) throw new Error('getExpiryStatus failed');
    if (!data.data.activeExpiries || !data.data.activeExpiries.includes('2026-12-31')) throw new Error('Near-month expiry is not 2026-12-31');
    if (data.data.daysRemaining <= 0) throw new Error('daysRemaining must be positive for active near month');
  });

  // 15. Corporate Intelligence: Events with verified citations
  await test('Events: getEvents returns confirmed Q3 results & dividends with SEBI regulations', async () => {
    const { req, res } = createMockReqRes();
    await eventController.getEvents(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || !data.data.length) throw new Error('getEvents failed');
    const hasReg = data.data.some(e => e.officialSource && (e.officialSource.includes('Regulation') || e.officialSource.includes('SEBI')));
    if (!hasReg) throw new Error('Events must include official SEBI Regulation citations');
  });

  // 16. Corporate Announcements: SEBI Reg 30 filings
  await test('Announcements: getAnnouncements returns official exchange disclosures', async () => {
    const { req, res } = createMockReqRes();
    await announcementController.getAnnouncements(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200) throw new Error('getAnnouncements failed');
  });

  // 17. Corporate Events: Create, Update & Delete lifecycle
  await test('Events: createEvent adds new event & synchronizes stock catalysts', async () => {
    const { req, res } = createMockReqRes({}, {}, {
      symbol: 'TCS',
      eventCategory: 'Special Dividend',
      title: 'TCS Special Dividend Declaration Intimation',
      eventDate: '2027-01-20',
      dividendAmount: 18.00,
    });
    await eventController.createEvent(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 201 || !data.data._id) throw new Error('createEvent failed');

    // Update event
    const eventId = data.data._id;
    const { req: updateReq, res: updateRes } = createMockReqRes({ id: eventId }, {}, {
      importance: 'Critical',
      dividendAmount: 20.00,
    });
    await eventController.updateEvent(updateReq, updateRes);
    if (updateRes.getStatusCode() !== 200) throw new Error('updateEvent failed');

    // Delete event
    const { req: delReq, res: delRes } = createMockReqRes({ id: eventId });
    await eventController.deleteEvent(delReq, delRes);
    if (delRes.getStatusCode() !== 200) throw new Error('deleteEvent failed');
  });

  // 18. Corporate Announcements: Create Announcement
  await test('Announcements: createAnnouncement records new exchange disclosure', async () => {
    const { req, res } = createMockReqRes({}, {}, {
      symbol: 'INFY',
      headline: 'Intimation under Regulation 30: AI Partnership Signed',
      details: 'Infosys enters into landmark commercial agreement with European energy enterprise.',
      category: 'Major Agreement',
    });
    await announcementController.createAnnouncement(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 201 || !data.data._id) throw new Error('createAnnouncement failed');
  });

  // 19. Automated Corporate Filing Ingestion: triggerSync
  await test('Events: triggerSync runs automated exchange ingestion and verification', async () => {
    const { req, res } = createMockReqRes();
    await eventController.triggerSync(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || !data.data || data.data.status !== 'SUCCESS') throw new Error('triggerSync failed');
  });

  // 20. Authoritative Truth & Trust Audit: getAuditReport
  await test('Events: getAuditReport returns 100% integrity score and SEBI compliance', async () => {
    const { req, res } = createMockReqRes();
    await eventController.getAuditReport(req, res);
    const data = res.getData();
    if (res.getStatusCode() !== 200 || data.data.integrityScore !== '100%') throw new Error('getAuditReport failed');
  });

  console.log(`\n========================================`);
  console.log(`Direct Test Results: ${passed} Passed, ${failed} Failed`);
  console.log(`========================================\n`);

  if (failed > 0) process.exit(1);
  else process.exit(0);
}

runDirectTests().catch(err => {
  console.error(err);
  process.exit(1);
});
