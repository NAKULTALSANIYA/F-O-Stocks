const providerManager = require('../providers/providerManager');
const dataService = require('../services/dataService');
const { sendSuccess, sendError } = require('../utils/responseFormatter');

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

module.exports = {
  getOptionChain,
  getExpiries,
  getOptionSummary,
};
