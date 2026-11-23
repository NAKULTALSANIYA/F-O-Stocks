// In-process integration test runner for all controllers and services
const dataService = require('./src/services/dataService');
const authController = require('./src/controllers/authController');
const stockController = require('./src/controllers/stockController');
const optionController = require('./src/controllers/optionController');
const eventController = require('./src/controllers/eventController');
const newsController = require('./src/controllers/newsController');
const announcementController = require('./src/controllers/announcementController');
const watchlistController = require('./src/controllers/watchlistController');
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

  // 11. Watchlists CRUD
  await test('Watchlists: get & create', async () => {
    const { req: getReq, res: getRes } = createMockReqRes();
    await watchlistController.getWatchlists(getReq, getRes);
    if (getRes.getStatusCode() !== 200) throw new Error('getWatchlists failed');

    const { req: postReq, res: postRes } = createMockReqRes({}, {}, {
      name: 'High Beta F&O',
      description: 'Volatile options plays',
      symbols: ['TATAMOTORS', 'POLYCAB'],
    });
    await watchlistController.createWatchlist(postReq, postRes);
    if (postRes.getStatusCode() !== 201) throw new Error('createWatchlist failed');
  });

  // 12. Alerts CRUD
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

  // 13. Auth (Register & Login)
  await test('Auth: register & login', async () => {
    const uniqueEmail = `trader_${Date.now()}@nse-fno.com`;
    const { req: regReq, res: regRes } = createMockReqRes({}, {}, {
      name: 'Professional Trader',
      email: uniqueEmail,
      password: 'mypassword123',
    });
    await authController.register(regReq, regRes);
    const regData = regRes.getData();
    if (regRes.getStatusCode() !== 201 || !regData.data.token) throw new Error('Register failed');

    const { req: logReq, res: logRes } = createMockReqRes({}, {}, {
      email: uniqueEmail,
      password: 'mypassword123',
    });
    await authController.login(logReq, logRes);
    const logData = logRes.getData();
    if (logRes.getStatusCode() !== 200 || !logData.data.token) throw new Error('Login failed');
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
