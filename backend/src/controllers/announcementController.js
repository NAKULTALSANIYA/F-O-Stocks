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

// @desc    Ingest or create a new corporate announcement (SEBI Regulation 30 disclosure)
// @route   POST /api/announcements
const createAnnouncement = async (req, res) => {
  try {
    const {
      symbol,
      companyName,
      headline,
      details,
      category = 'General Announcement',
      filingDate,
      exchange = 'NSE',
      sourceUrl,
      attachmentUrl,
    } = req.body;

    if (!symbol || !headline || !details) {
      return sendError(res, 'Symbol, headline, and details are required', 400);
    }

    const stock = await dataService.getStockBySymbol(symbol);
    const resolvedName = companyName || (stock ? stock.companyName : symbol);

    const announcement = await dataService.createAnnouncement({
      symbol: symbol.toUpperCase(),
      companyName: resolvedName,
      headline,
      details,
      category,
      filingDate: filingDate ? new Date(filingDate) : new Date(),
      exchange,
      sourceUrl: sourceUrl || `https://www.nseindia.com/companies-listing/corporate-filings-announcements?symbol=${symbol.toUpperCase()}`,
      attachmentUrl,
    });

    return sendSuccess(res, announcement, 'Announcement recorded successfully', 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getAnnouncements,
  getAnnouncementsBySymbol,
  createAnnouncement,
};
