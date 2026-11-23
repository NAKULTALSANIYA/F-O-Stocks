// Automated Test Suite for NSE Stock Options Intelligence Platform Endpoints
const http = require('http');

const PORT = 5001;

function makeRequest(path, method = 'GET', body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      timeout: 3000,
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`Timeout requesting ${path}`));
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Starting API Verification Tests...\n');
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

  // 1. Health check
  await test('GET /health', async () => {
    const res = await makeRequest('/health');
    if (res.status !== 200 || res.body.status !== 'ONLINE') throw new Error(`Status ${res.status}`);
  });

  // 2. Dashboard summary
  await test('GET /api/dashboard/summary', async () => {
    const res = await makeRequest('/api/dashboard/summary');
    if (res.status !== 200 || !res.body.data.summaryCards) throw new Error('Invalid dashboard data');
    if (res.body.data.summaryCards.totalFOStocks <= 0) throw new Error('No F&O stocks found');
  });

  // 3. Stocks list
  await test('GET /api/stocks (All Stocks & Pagination)', async () => {
    const res = await makeRequest('/api/stocks?limit=10');
    if (res.status !== 200 || !Array.isArray(res.body.data)) throw new Error('Invalid stocks response');
    if (res.body.data.length === 0) throw new Error('Empty stock list');
  });

  // 4. Stock detail
  await test('GET /api/stocks/RELIANCE (Detail, Events, News)', async () => {
    const res = await makeRequest('/api/stocks/RELIANCE');
    if (res.status !== 200 || res.body.data.stock.symbol !== 'RELIANCE') throw new Error('Reliance not returned');
  });

  // 5. Categorization - Large Cap
  await test('GET /api/stocks/category/large (Large Cap)', async () => {
    const res = await makeRequest('/api/stocks/category/large');
    if (res.status !== 200 || res.body.data.length === 0) throw new Error('No large cap stocks');
  });

  // 6. Search
  await test('GET /api/stocks/search?q=TATA', async () => {
    const res = await makeRequest('/api/stocks/search?q=TATA');
    if (res.status !== 200 || res.body.data.length === 0) throw new Error('No search results for TATA');
  });

  // 7. Option Chain
  await test('GET /api/options/RELIANCE/chain', async () => {
    const res = await makeRequest('/api/options/RELIANCE/chain');
    if (res.status !== 200 || !res.body.data.contracts || res.body.data.contracts.length === 0) {
      throw new Error('Option chain missing contracts');
    }
    if (typeof res.body.data.pcr !== 'number') throw new Error('PCR missing');
  });

  // 8. Corporate Events
  await test('GET /api/events/upcoming', async () => {
    const res = await makeRequest('/api/events/upcoming');
    if (res.status !== 200 || !Array.isArray(res.body.data)) throw new Error('Events not returned');
  });

  // 9. Financial News
  await test('GET /api/news/important', async () => {
    const res = await makeRequest('/api/news/important');
    if (res.status !== 200 || !Array.isArray(res.body.data)) throw new Error('News not returned');
  });

  // 10. Watchlists
  await test('GET /api/watchlists', async () => {
    const res = await makeRequest('/api/watchlists');
    if (res.status !== 200 || !Array.isArray(res.body.data)) throw new Error('Watchlists not returned');
  });

  // 11. Auth Flow
  await test('POST /api/auth/register & Login', async () => {
    const testEmail = `trader_${Date.now()}@fnotest.in`;
    const regRes = await makeRequest('/api/auth/register', 'POST', {
      name: 'Test Trader',
      email: testEmail,
      password: 'password123',
    });
    if (regRes.status !== 201 || !regRes.body.data.token) throw new Error('Registration failed');

    const loginRes = await makeRequest('/api/auth/login', 'POST', {
      email: testEmail,
      password: 'password123',
    });
    if (loginRes.status !== 200 || !loginRes.body.data.token) throw new Error('Login failed');
  });

  console.log(`\n========================================`);
  console.log(`Test Results: ${passed} Passed, ${failed} Failed`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

// Start test runner
runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
