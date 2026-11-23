const dataService = require('../services/dataService');
const { sendSuccess, sendError, paginate } = require('../utils/responseFormatter');

// @desc    Get all eligible NSE F&O stocks with optional filtering
// @route   GET /api/stocks
const getAllStocks = async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice, minChange, maxChange, liquidity, sort = 'marketCap', order = 'desc', page = 1, limit = 50 } = req.query;

    let stocks = await dataService.getStocks();

    // Filters
    if (category) {
      const catLower = category.toLowerCase();
      stocks = stocks.filter(s => s.marketCapCategory.toLowerCase().replace(/\s+/g, '') === catLower.replace(/\s+/g, ''));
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
        all: stocks.length,
        largeCap: stocks.filter(s => s.marketCapCategory === 'Large Cap').length,
        midCap: stocks.filter(s => s.marketCapCategory === 'Mid Cap').length,
        smallCap: stocks.filter(s => s.marketCapCategory === 'Small Cap').length,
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
    const c = category.toLowerCase();
    if (c.includes('mid')) categoryName = 'Mid Cap';
    else if (c.includes('small')) categoryName = 'Small Cap';

    const stocks = await dataService.getStocks({ marketCapCategory: categoryName });
    return sendSuccess(res, stocks, `${categoryName} stocks retrieved`, 200, { count: stocks.length });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Quick search across F&O symbols & company names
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
      .filter(s => s.symbol.includes(queryUpper) || s.companyName.toUpperCase().includes(queryUpper))
      .slice(0, 10)
      .map(s => ({
        symbol: s.symbol,
        companyName: s.companyName,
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

module.exports = {
  getAllStocks,
  getStockBySymbol,
  getStocksByCategory,
  searchStocks,
};
