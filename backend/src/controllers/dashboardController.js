const dataService = require('../services/dataService');
const providerManager = require('../providers/providerManager');
const liveMarketService = require('../services/liveMarketService');
const { getDbStatus } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/responseFormatter');

// @desc    Get high-level summary cards and sections for Main Dashboard
// @route   GET /api/dashboard/summary
const getDashboardSummary = async (req, res) => {
  try {
    const [stocks, events, news, announcements, syncLogs, notifications] = await Promise.all([
      dataService.getStocks(),
      dataService.getCorporateEvents(),
      dataService.getNews(),
      dataService.getAnnouncements(),
      dataService.getSyncLogs(),
      dataService.getNotifications(),
    ]);

    const largeCapCount = stocks.filter(s => s.marketCapCategory === 'Large Cap').length;
    const midCapCount = stocks.filter(s => s.marketCapCategory === 'Mid Cap').length;
    const smallCapCount = stocks.filter(s => s.marketCapCategory === 'Small Cap').length;

    const now = new Date();
    const upcomingEvents = events.filter(e => new Date(e.eventDate) >= now);
    const upcomingResults = events.filter(e => e.eventCategory.includes('Results') && new Date(e.eventDate) >= now);
    const upcomingDividends = events.filter(e => e.eventCategory.includes('Dividend') && new Date(e.eventDate) >= now);
    const upcomingBoardMeetings = events.filter(e => e.eventCategory.includes('Board Meeting') && new Date(e.eventDate) >= now);
    const highImpactNews = news.filter(n => n.impact === 'High');

    // Market gainers & losers among F&O stocks
    const topGainers = [...stocks].sort((a, b) => b.pChange - a.pChange).slice(0, 5);
    const topLosers = [...stocks].sort((a, b) => a.pChange - b.pChange).slice(0, 5);
    const topOI = [...stocks].sort((a, b) => b.totalOI - a.totalOI).slice(0, 5);

    const providerStatus = await providerManager.getProviderStatus();
    const dbStatus = getDbStatus();

    return sendSuccess(res, {
      summaryCards: {
        totalFOStocks: stocks.length,
        largeCapFOStocks: largeCapCount,
        midCapFOStocks: midCapCount,
        smallCapFOStocks: smallCapCount,
        upcomingEventsCount: upcomingEvents.length,
        upcomingResultsCount: upcomingResults.length,
        upcomingDividendsCount: upcomingDividends.length,
        upcomingBoardMeetingsCount: upcomingBoardMeetings.length,
        highImpactNewsCount: highImpactNews.length,
      },
      sections: {
        allStocks: stocks.map(s => ({ symbol: s.symbol, pChange: s.pChange, currentPrice: s.currentPrice })),
        recentlyUpdatedStocks: stocks.slice(0, 8),
        upcomingResults: upcomingResults.slice(0, 6),
        upcomingDividends: upcomingDividends.slice(0, 6),
        upcomingBoardMeetings: upcomingBoardMeetings.slice(0, 6),
        importantAnnouncements: announcements.slice(0, 6),
        latestNews: news.slice(0, 6),
        topGainers,
        topLosers,
        topOI,
      },
      notifications: notifications.slice(0, 5),
      indices: liveMarketService.getIndices(),
      systemStatus: {
        database: dbStatus,
        marketDataProvider: providerStatus,
        universe: liveMarketService.getUniverseSyncStatus(),
        marketSession: {
          exchange: 'NSE',
          tradingDay: 'Trading Day',
          marketStatus: 'Market Open (09:15 - 15:30 IST)',
          currentIST: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
        },
      },
    }, 'Dashboard summary retrieved successfully');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get market data provider & system health status
// @route   GET /api/dashboard/status
const getSystemStatus = async (req, res) => {
  try {
    const providerStatus = await providerManager.getProviderStatus();
    const dbStatus = getDbStatus();
    const syncLogs = await dataService.getSyncLogs();

    return sendSuccess(res, {
      provider: providerStatus,
      database: dbStatus,
      recentSyncs: syncLogs.slice(0, 10),
    });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getDashboardSummary,
  getSystemStatus,
};
