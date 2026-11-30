const express = require('express');
const router = express.Router();
const liveMarketService = require('../services/liveMarketService');
const marketHoursUtil = require('../utils/marketHoursUtil');
const cacheService = require('../services/cacheService');
const dataService = require('../services/dataService');
const { sendSuccess, sendError } = require('../utils/responseFormatter');

// @desc    Get live benchmark index figures (NIFTY 50, SENSEX, BANK NIFTY)
// @route   GET /api/market/indices
router.get('/indices', (req, res) => {
  const cached = cacheService.get('market:indices');
  if (cached) {
    return sendSuccess(res, { ...cached, isCached: true }, 'Market indices retrieved from cache');
  }
  const indices = liveMarketService.getIndices();
  cacheService.set('market:indices', indices, marketHoursUtil.getOptimalTTL('INDICES'));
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

// @desc    Get real-time NSE market session status (Open/Closed, Pre-market, Time until close/open)
// @route   GET /api/market/status
router.get('/status', (req, res) => {
  const status = marketHoursUtil.getMarketStatus();
  return sendSuccess(res, status, 'Market status retrieved successfully');
});

// @desc    Get unified background synchronization & cache telemetry
// @route   GET /api/market/sync-summary
router.get('/sync-summary', (req, res) => {
  const summary = liveMarketService.getMarketSyncSummary(dataService);
  return sendSuccess(res, summary, 'Market sync and cache telemetry retrieved successfully');
});

// @desc    Get in-memory TTL cache statistics
// @route   GET /api/market/cache
router.get('/cache', (req, res) => {
  const stats = cacheService.getStats();
  return sendSuccess(res, stats, 'Cache statistics retrieved successfully');
});

// @desc    Flush or invalidate in-memory cache
// @route   POST /api/market/cache/clear
router.post('/cache/clear', (req, res) => {
  const { pattern } = req.body || {};
  let clearedCount = 0;
  if (pattern) {
    clearedCount = cacheService.delPattern(pattern);
  } else {
    clearedCount = cacheService.flush();
  }
  return sendSuccess(res, { clearedCount, pattern: pattern || 'ALL' }, 'Cache cleared successfully');
});

// @desc    Trigger on-demand market quote synchronization (with optional ?force=true)
// @route   POST /api/market/sync
router.post('/sync', async (req, res) => {
  try {
    const force = req.query.force === 'true' || req.body?.force === true;
    const result = await liveMarketService.syncAllLiveQuotes(dataService, req.io, force);
    return sendSuccess(res, result, 'Market synchronization initiated');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
});

module.exports = router;
