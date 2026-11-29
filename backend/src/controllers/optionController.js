const providerManager = require('../providers/providerManager');
const dataService = require('../services/dataService');
const { sendSuccess, sendError, paginate } = require('../utils/responseFormatter');
const { calculateOptionPrice, calculateGreeks } = require('../utils/blackScholes');

// @desc    Scan and rank ATM Straddles across all 269 F&O stocks
// @route   GET /api/options/scanner/straddles
const getStraddleScanner = async (req, res) => {
  try {
    const {
      tab = 'all',
      category,
      search,
      maxMove,
      maxOutlay,
      sort = 'moveRequiredPct',
      order = 'asc',
      page = 1,
      limit = 500,
    } = req.query;

    const allStocks = await dataService.getStocks();
    const { EXPIRIES } = require('../utils/fnoUniverseData');

    const defaultExpiry = EXPIRIES && EXPIRIES.length > 0 ? EXPIRIES[0] : '2026-12-31';
    const now = new Date();
    const expDate = new Date(defaultExpiry);
    const diffDays = Math.max(1, Math.round((expDate - now) / (1000 * 60 * 60 * 24)));
    const T = diffDays / 365;
    const r = 0.065;

    let items = allStocks.map((stock) => {
      const S = Number(stock.currentPrice) || 100;
      const interval = Number(stock.strikeInterval) || 20;
      const atmStrike = Math.round(S / interval) * interval || S;
      const baseIV = 0.18 + (stock.liquidityRating === 'High' ? 0.04 : 0.08);
      const moneyness = Math.abs(Math.log(S / atmStrike));
      const sigma = baseIV + (moneyness * 0.15);

      const cePrice = calculateOptionPrice('CE', S, atmStrike, T, r, sigma);
      const pePrice = calculateOptionPrice('PE', S, atmStrike, T, r, sigma);
      const ceGreeks = calculateGreeks('CE', S, atmStrike, T, r, sigma);
      const peGreeks = calculateGreeks('PE', S, atmStrike, T, r, sigma);

      const combinedPremium = Number((cePrice + pePrice).toFixed(2));
      const lotSize = Number(stock.lotSize) || 250;
      const totalOutlay = Math.round(combinedPremium * lotSize);
      const upperBreakeven = Number((atmStrike + combinedPremium).toFixed(2));
      const lowerBreakeven = Number((atmStrike - combinedPremium).toFixed(2));
      const moveRequiredPct = Number(((combinedPremium / S) * 100).toFixed(2));
      const straddleIV = Number((sigma * 100).toFixed(1));
      const netDelta = Number((ceGreeks.delta + peGreeks.delta).toFixed(2));

      return {
        symbol: stock.symbol,
        companyName: stock.companyName,
        sector: stock.sector,
        marketCap: stock.marketCap,
        marketCapCategory: stock.marketCapCategory,
        currentPrice: S,
        change: stock.change || 0,
        pChange: stock.pChange || 0,
        lotSize,
        strikeInterval: interval,
        atmStrike,
        cePrice: Number(cePrice.toFixed(2)),
        pePrice: Number(pePrice.toFixed(2)),
        combinedPremium,
        totalOutlay,
        upperBreakeven,
        lowerBreakeven,
        moveRequiredPct,
        straddleIV,
        netDelta,
        pcr: stock.pcr || 1.0,
        liquidityRating: stock.liquidityRating || 'High',
        hasUpcomingResults: Boolean(stock.hasUpcomingResults),
        hasUpcomingDividend: Boolean(stock.hasUpcomingDividend),
        hasUpcomingBoardMeeting: Boolean(stock.hasUpcomingBoardMeeting),
        expiryDate: defaultExpiry,
        daysToExpiry: diffDays,
      };
    });

    // Market summary stats computed across entire universe
    const totalCount = items.length;
    const avgMove = totalCount > 0 ? Number((items.reduce((acc, it) => acc + it.moveRequiredPct, 0) / totalCount).toFixed(2)) : 0;
    const sortedByMove = [...items].sort((a, b) => a.moveRequiredPct - b.moveRequiredPct);
    const sortedByIV = [...items].sort((a, b) => b.straddleIV - a.straddleIV);
    const earningsStocksCount = items.filter(it => it.hasUpcomingResults || it.hasUpcomingDividend || it.hasUpcomingBoardMeeting).length;

    const summary = {
      totalUniverse: totalCount,
      avgMoveRequiredPct: avgMove,
      lowestMoveStraddle: sortedByMove[0] ? { symbol: sortedByMove[0].symbol, move: sortedByMove[0].moveRequiredPct } : null,
      highestIVStraddle: sortedByIV[0] ? { symbol: sortedByIV[0].symbol, iv: sortedByIV[0].straddleIV } : null,
      earningsCatalystCount: earningsStocksCount,
      expiryDate: defaultExpiry,
      daysToExpiry: diffDays,
    };

    // Filter by Tab presets
    if (tab === 'cheapest') {
      items = items.filter(it => it.moveRequiredPct <= 2.5);
    } else if (tab === 'earnings') {
      items = items.filter(it => it.hasUpcomingResults || it.hasUpcomingDividend || it.hasUpcomingBoardMeeting);
    } else if (tab === 'high_iv') {
      items = items.filter(it => it.straddleIV >= 24);
    } else if (tab === 'low_iv') {
      items = items.filter(it => it.straddleIV < 23);
    } else if (tab === 'large_cap') {
      items = items.filter(it => it.marketCapCategory === 'Large Cap');
    } else if (tab === 'mid_cap') {
      items = items.filter(it => it.marketCapCategory === 'Mid Cap');
    } else if (tab === 'small_cap') {
      items = items.filter(it => it.marketCapCategory === 'Small Cap');
    }

    // Filter by Category
    if (category && category !== 'ALL') {
      items = items.filter(it => it.marketCapCategory.toLowerCase().replace(/[\s-]/g, '') === category.toLowerCase().replace(/[\s-]/g, ''));
    }

    // Filter by Search
    if (search) {
      const q = search.toUpperCase();
      items = items.filter(it => it.symbol.includes(q) || it.companyName.toUpperCase().includes(q));
    }

    // Filter by maxMove
    if (maxMove) {
      items = items.filter(it => it.moveRequiredPct <= parseFloat(maxMove));
    }

    // Filter by maxOutlay
    if (maxOutlay) {
      items = items.filter(it => it.totalOutlay <= parseFloat(maxOutlay));
    }

    // Sorting
    items.sort((a, b) => {
      let aVal = a[sort] !== undefined ? a[sort] : a.moveRequiredPct;
      let bVal = b[sort] !== undefined ? b[sort] : b.moveRequiredPct;
      return order === 'desc' ? bVal - aVal : aVal - bVal;
    });

    const paginated = paginate(items, page, limit);

    return sendSuccess(res, {
      summary,
      straddles: paginated.results,
      results: paginated.results,
      pagination: paginated.pagination,
    }, 'Option straddle scanner results retrieved successfully');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get complete option chain for a given stock symbol and expiry date
// @route   GET /api/options/:symbol/chain
const getOptionChain = async (req, res) => {
  try {
    const { symbol } = req.params;
    const { expiry } = req.query;

    const stock = await dataService.getStockBySymbol(symbol);
    if (!stock) {
      return sendError(res, `Stock ${symbol} is not currently an eligible NSE F&O security`, 404);
    }

    const activeProvider = providerManager.getActiveProvider();
    const expiryDate = expiry || stock.availableExpiries[0];
    const chainData = await activeProvider.getOptionChain(symbol, expiryDate);

    if (!chainData) {
      return sendError(res, `Could not generate or fetch option chain for ${symbol} on ${expiryDate}`, 500);
    }

    return sendSuccess(res, chainData, 'Option chain retrieved successfully');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get available expiry dates for an F&O stock
// @route   GET /api/options/:symbol/expiries
const getExpiries = async (req, res) => {
  try {
    const { symbol } = req.params;
    const stock = await dataService.getStockBySymbol(symbol);
    if (!stock) {
      return sendError(res, `Stock ${symbol} not found`, 404);
    }

    return sendSuccess(res, {
      symbol: stock.symbol,
      expiries: stock.availableExpiries || [],
      currentExpiry: stock.availableExpiries ? stock.availableExpiries[0] : null,
    });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get option summary snapshot (PCR, Max Pain, ATM Strike, Total OI)
// @route   GET /api/options/:symbol
const getOptionSummary = async (req, res) => {
  try {
    const { symbol } = req.params;
    const stock = await dataService.getStockBySymbol(symbol);
    if (!stock) {
      return sendError(res, `Stock ${symbol} not found`, 404);
    }

    const activeProvider = providerManager.getActiveProvider();
    const chainData = await activeProvider.getOptionChain(symbol, stock.availableExpiries[0]);

    return sendSuccess(res, {
      symbol: stock.symbol,
      underlyingPrice: stock.currentPrice,
      lotSize: stock.lotSize,
      pcr: chainData.pcr,
      maxPain: chainData.maxPain,
      atmStrike: chainData.atmStrike,
      totalCallOI: chainData.totalCallOI,
      totalPutOI: chainData.totalPutOI,
      highestCallOIStrike: chainData.highestCallOIStrike,
      highestPutOIStrike: chainData.highestPutOIStrike,
      providerStatus: chainData.providerStatus,
      lastUpdated: chainData.lastUpdated,
    });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get real-time option expiry status and MongoDB TTL auto-purge engine health
// @route   GET /api/options/expiry/status
const getExpiryStatus = async (req, res) => {
  try {
    const expiryService = require('../services/expiryService');
    const status = await expiryService.getExpiryStatus();
    return sendSuccess(res, status, 'Expiry and TTL engine status retrieved successfully');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getStraddleScanner,
  getOptionChain,
  getExpiries,
  getOptionSummary,
  getExpiryStatus,
};
