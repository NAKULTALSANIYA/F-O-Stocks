const dataService = require('../services/dataService');
const { sendSuccess, sendError, paginate } = require('../utils/responseFormatter');

// @desc    Get corporate announcements (Regulation 30 filings)
// @route   GET /api/announcements
const getAnnouncements = async (req, res) => {
  try {
    const { symbol, category, exchange, page = 1, limit = 30 } = req.query;

    let announcements = await dataService.getAnnouncements();

    if (symbol) {
      announcements = announcements.filter(a => a.symbol === symbol.toUpperCase());
    }

    if (category) {
      announcements = announcements.filter(a => a.category.toLowerCase().includes(category.toLowerCase()));
    }

    if (exchange) {
      announcements = announcements.filter(a => a.exchange === exchange.toUpperCase() || a.exchange === 'BOTH');
    }

    const paginated = paginate(announcements, page, limit);

    return sendSuccess(res, paginated.results, 'Corporate announcements retrieved', 200, {
      pagination: paginated.pagination,
      totalAnnouncements: announcements.length,
    });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get corporate announcements for a specific stock symbol
// @route   GET /api/announcements/:symbol
const getAnnouncementsBySymbol = async (req, res) => {
  try {
    const { symbol } = req.params;
    const announcements = await dataService.getAnnouncements({ symbol: symbol.toUpperCase() });
    return sendSuccess(res, announcements, `Announcements for ${symbol.toUpperCase()} retrieved`);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getAnnouncements,
  getAnnouncementsBySymbol,
};
