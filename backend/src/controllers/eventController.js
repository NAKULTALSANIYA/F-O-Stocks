const dataService = require('../services/dataService');
const { sendSuccess, sendError, paginate } = require('../utils/responseFormatter');

// @desc    Get corporate events with filtering (category, verification status, date range)
// @route   GET /api/events
const getEvents = async (req, res) => {
  try {
    const { category, symbol, timeframe, status, startDate, endDate, page = 1, limit = 50 } = req.query;

    let events = await dataService.getCorporateEvents();

    if (symbol) {
      events = events.filter(e => e.symbol === symbol.toUpperCase());
    }

    if (category) {
      events = events.filter(e => e.eventCategory.toLowerCase() === category.toLowerCase());
    }

    if (status) {
      events = events.filter(e => e.verificationStatus.toLowerCase() === status.toLowerCase());
    }

    const now = new Date();
    if (timeframe) {
      if (timeframe === 'today') {
        events = events.filter(e => {
          const d = new Date(e.eventDate);
          return d.toDateString() === now.toDateString();
        });
      } else if (timeframe === '7days') {
        const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        events = events.filter(e => new Date(e.eventDate) >= now && new Date(e.eventDate) <= in7Days);
      } else if (timeframe === '15days') {
        const in15Days = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
        events = events.filter(e => new Date(e.eventDate) >= now && new Date(e.eventDate) <= in15Days);
      } else if (timeframe === '30days') {
        const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        events = events.filter(e => new Date(e.eventDate) >= now && new Date(e.eventDate) <= in30Days);
      }
    }

    if (startDate && endDate) {
      const s = new Date(startDate);
      const e = new Date(endDate);
      events = events.filter(item => new Date(item.eventDate) >= s && new Date(item.eventDate) <= e);
    }

    const paginated = paginate(events, page, limit);

    return sendSuccess(res, paginated.results, 'Corporate events retrieved', 200, {
      pagination: paginated.pagination,
      totalEvents: events.length,
      breakdown: {
        results: events.filter(e => e.eventCategory.includes('Results')).length,
        dividends: events.filter(e => e.eventCategory.includes('Dividend')).length,
        boardMeetings: events.filter(e => e.eventCategory.includes('Board Meeting')).length,
        bonusSplits: events.filter(e => e.eventCategory.includes('Bonus') || e.eventCategory.includes('Split')).length,
      },
    });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get upcoming verified corporate events
// @route   GET /api/events/upcoming
const getUpcomingEvents = async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const now = new Date();
    const allEvents = await dataService.getCorporateEvents();

    const upcoming = allEvents
      .filter(e => new Date(e.eventDate) >= now)
      .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate))
      .slice(0, parseInt(limit, 10));

    return sendSuccess(res, upcoming, 'Upcoming corporate events retrieved', 200, { count: upcoming.length });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get corporate events for a specific stock symbol
// @route   GET /api/events/:symbol
const getEventsBySymbol = async (req, res) => {
  try {
    const { symbol } = req.params;
    const events = await dataService.getCorporateEvents({ symbol: symbol.toUpperCase() });
    return sendSuccess(res, events, `Events for ${symbol.toUpperCase()} retrieved`);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getEvents,
  getUpcomingEvents,
  getEventsBySymbol,
};
