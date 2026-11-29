const dataService = require('../services/dataService');
const { sendSuccess, sendError, paginate } = require('../utils/responseFormatter');

// Normalizes and robustly matches market cap categories (e.g. 'large-cap', 'Large Cap', 'large')
const matchCategory = (stockCategory, targetCategory) => {
  if (!targetCategory || targetCategory.toLowerCase() === 'all') return true;
  const target = targetCategory.toLowerCase().replace(/[\s\-_]+/g, '');
  const stock = (stockCategory || '').toLowerCase().replace(/[\s\-_]+/g, '');

  if (target.includes('large') && stock.includes('large')) return true;
  if (target.includes('mid') && stock.includes('mid')) return true;
  if (target.includes('small') && stock.includes('small')) return true;

  return stock === target;
};

// @desc    Get all eligible NSE F&O stocks with optional filtering
// @route   GET /api/stocks
const getAllStocks = async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice, minChange, maxChange, liquidity, sort = 'marketCap', order = 'desc', page = 1, limit = 500 } = req.query;

    const allStocks = await dataService.getStocks();
    let stocks = allStocks;

    // Filters
    if (category && category.toLowerCase() !== 'all') {
      stocks = stocks.filter(s => matchCategory(s.marketCapCategory, category));
    }

    if (search) {
      const q = search.toUpperCase();
      stocks = stocks.filter(s => s.symbol.includes(q) || s.companyName.toUpperCase().includes(q) || s.isin.includes(q));
    }

    if (liquidity) {
      stocks = stocks.filter(s => s.liquidityRating.toLowerCase() === liquidity.toLowerCase());
    }

    if (minPrice) {
      stocks = stocks.filter(s => s.currentPrice >= parseFloat(minPrice));
    }

    if (maxPrice) {
      stocks = stocks.filter(s => s.currentPrice <= parseFloat(maxPrice));
    }

    if (minChange) {
      stocks = stocks.filter(s => s.pChange >= parseFloat(minChange));
    }

    if (maxChange) {
      stocks = stocks.filter(s => s.pChange <= parseFloat(maxChange));
    }

    // Sorting
    stocks.sort((a, b) => {
      const valA = a[sort] !== undefined ? a[sort] : 0;
      const valB = b[sort] !== undefined ? b[sort] : 0;
      return order === 'asc' ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1);
    });

    const paginated = paginate(stocks, page, limit);

    return sendSuccess(res, paginated.results, 'Stocks retrieved successfully', 200, {
      pagination: paginated.pagination,
      totalStocks: stocks.length,
      categoryCounts: {
        all: allStocks.length,
        largeCap: allStocks.filter(s => s.marketCapCategory === 'Large Cap').length,
        midCap: allStocks.filter(s => s.marketCapCategory === 'Mid Cap').length,
        smallCap: allStocks.filter(s => s.marketCapCategory === 'Small Cap').length,
      },
    });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get stock by symbol with complete intelligence profile
// @route   GET /api/stocks/:symbol
const getStockBySymbol = async (req, res) => {
  try {
    const { symbol } = req.params;
    const stock = await dataService.getStockBySymbol(symbol);

    if (!stock) {
      return sendError(res, `Stock symbol ${symbol.toUpperCase()} not found in eligible NSE F&O list`, 404);
    }

    // Attach upcoming events and recent news for this specific stock
    const events = await dataService.getCorporateEvents({ symbol: stock.symbol });
    const news = await dataService.getNews({ symbol: stock.symbol });
    const announcements = await dataService.getAnnouncements({ symbol: stock.symbol });

    return sendSuccess(res, {
      stock,
      events,
      news,
      announcements,
      totalEvents: events.length,
      totalNews: news.length,
    }, 'Stock intelligence retrieved');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get stocks categorized by AMFI (Large Cap, Mid Cap, Small Cap)
// @route   GET /api/stocks/category/:category
const getStocksByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    let categoryName = 'Large Cap';
    const c = (category || '').toLowerCase().replace(/[\s\-_]+/g, '');
    if (c.includes('mid')) categoryName = 'Mid Cap';
    else if (c.includes('small')) categoryName = 'Small Cap';
    else if (c.includes('large')) categoryName = 'Large Cap';

    const stocks = await dataService.getStocks({ marketCapCategory: categoryName });
    return sendSuccess(res, stocks, `${categoryName} stocks retrieved`, 200, { count: stocks.length });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Quick search across F&O symbols, company names & ISINs
// @route   GET /api/stocks/search
const searchStocks = async (req, res) => {
  try {
    const { q = '' } = req.query;
    if (!q.trim()) {
      return sendSuccess(res, []);
    }
    const queryUpper = q.toUpperCase();
    const stocks = await dataService.getStocks();
    const matches = stocks
      .filter(s => s.symbol.includes(queryUpper) || s.companyName.toUpperCase().includes(queryUpper) || (s.isin && s.isin.includes(queryUpper)))
      .slice(0, 10)
      .map(s => ({
        symbol: s.symbol,
        companyName: s.companyName,
        isin: s.isin,
        currentPrice: s.currentPrice,
        pChange: s.pChange,
        marketCapCategory: s.marketCapCategory,
        lotSize: s.lotSize,
      }));

    return sendSuccess(res, matches);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Add or register a new stock into the F&O universe
// @route   POST /api/stocks
const addStock = async (req, res) => {
  try {
    const { symbol, companyName, currentPrice } = req.body;
    if (!symbol || !companyName || currentPrice === undefined) {
      return sendError(res, 'Symbol, company name, and current price are required', 400);
    }

    const createdStock = await dataService.addStock(req.body);
    return sendSuccess(res, createdStock, `Stock ${createdStock.symbol} added and verified successfully`, 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Trigger full daily cross-check and authoritative verification
// @route   POST /api/stocks/universe/verify
const verifyUniverse = async (req, res) => {
  try {
    const verificationService = require('../services/verificationService');
    const io = req.io;
    const report = await verificationService.runFullVerificationAndSync(dataService, io);
    return sendSuccess(res, report, 'Daily cross-check & verification completed successfully');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get Stock Universe metadata, AMFI tiers, provider status, and sync health
// @route   GET /api/stocks/universe/status
const getUniverseStatus = async (req, res) => {
  try {
    const verificationService = require('../services/verificationService');
    const liveMarketService = require('../services/liveMarketService');
    const stocks = await dataService.getStocks();
    const status = liveMarketService.getUniverseSyncStatus();
    const auditReport = verificationService.getVerificationReport();

    return sendSuccess(res, {
      ...status,
      ...auditReport,
      totalCount: stocks.length,
      categoryBreakdown: {
        all: stocks.length,
        largeCap: stocks.filter(s => s.marketCapCategory === 'Large Cap').length,
        midCap: stocks.filter(s => s.marketCapCategory === 'Mid Cap').length,
        smallCap: stocks.filter(s => s.marketCapCategory === 'Small Cap').length,
      },
    }, 'Stock Universe status retrieved successfully');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getAllStocks,
  getStockBySymbol,
  getStocksByCategory,
  searchStocks,
  getUniverseStatus,
  addStock,
  verifyUniverse,
};
