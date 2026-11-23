const dataService = require('../services/dataService');
const { sendSuccess, sendError, paginate } = require('../utils/responseFormatter');

// @desc    Get stock-related financial news with category & sentiment filters
// @route   GET /api/news
const getNews = async (req, res) => {
  try {
    const { category, symbol, impact, sentiment, page = 1, limit = 30 } = req.query;

    let news = await dataService.getNews();

    if (symbol) {
      news = news.filter(n => n.symbol === symbol.toUpperCase());
    }

    if (category) {
      news = news.filter(n => n.category.toLowerCase().includes(category.toLowerCase()));
    }

    if (impact) {
      news = news.filter(n => n.impact.toLowerCase() === impact.toLowerCase());
    }

    if (sentiment) {
      news = news.filter(n => n.sentiment.toLowerCase() === sentiment.toLowerCase());
    }

    const paginated = paginate(news, page, limit);

    return sendSuccess(res, paginated.results, 'Financial news retrieved', 200, {
      pagination: paginated.pagination,
      totalNews: news.length,
      aiSentimentDisclaimer: 'Sentiment analysis is algorithmically classified for research assistance and does not represent verified financial facts.',
    });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get high-impact financial news
// @route   GET /api/news/important
const getImportantNews = async (req, res) => {
  try {
    const allNews = await dataService.getNews();
    const important = allNews
      .filter(n => n.impact === 'High')
      .slice(0, 15);

    return sendSuccess(res, important, 'High impact news retrieved');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get news for a specific stock symbol
// @route   GET /api/news/:symbol
const getNewsBySymbol = async (req, res) => {
  try {
    const { symbol } = req.params;
    const news = await dataService.getNews({ symbol: symbol.toUpperCase() });
    return sendSuccess(res, news, `News for ${symbol.toUpperCase()} retrieved`);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getNews,
  getImportantNews,
  getNewsBySymbol,
};
