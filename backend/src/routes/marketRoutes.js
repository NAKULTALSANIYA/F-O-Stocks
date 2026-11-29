const express = require('express');
const router = express.Router();
const liveMarketService = require('../services/liveMarketService');
const { sendSuccess } = require('../utils/responseFormatter');

// @desc    Get live benchmark index figures (NIFTY 50, SENSEX, BANK NIFTY)
// @route   GET /api/market/indices
router.get('/indices', (req, res) => {
  const indices = liveMarketService.getIndices();
  return sendSuccess(res, indices, 'Market indices retrieved successfully');
});

// @desc    Get all current live market quotes
// @route   GET /api/market/quotes
router.get('/quotes', (req, res) => {
  const quotes = Array.from(liveMarketService.stockQuotes.entries()).map(([symbol, q]) => ({
    symbol,
    ...q,
  }));
  return sendSuccess(res, quotes, 'Market quotes retrieved successfully');
});

module.exports = router;
