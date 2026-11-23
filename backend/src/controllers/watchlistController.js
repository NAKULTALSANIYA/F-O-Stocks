const dataService = require('../services/dataService');
const { sendSuccess, sendError } = require('../utils/responseFormatter');

// @desc    Get all watchlists
// @route   GET /api/watchlists
const getWatchlists = async (req, res) => {
  try {
    const watchlists = await dataService.getWatchlists();
    return sendSuccess(res, watchlists, 'Watchlists retrieved');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Create a new watchlist
// @route   POST /api/watchlists
const createWatchlist = async (req, res) => {
  try {
    const { name, description = '', symbols = [] } = req.body;
    if (!name) {
      return sendError(res, 'Watchlist name is required', 400);
    }

    const newWatchlist = await dataService.createWatchlist({
      name,
      description,
      symbols: symbols.map(s => s.toUpperCase()),
      userId: req.user?.id,
    });

    return sendSuccess(res, newWatchlist, 'Watchlist created successfully', 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Update a watchlist (add/remove symbols, rename)
// @route   PUT /api/watchlists/:id
const updateWatchlist = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, symbols } = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (symbols) updateData.symbols = symbols.map(s => s.toUpperCase());

    const updated = await dataService.updateWatchlist(id, updateData);
    if (!updated) {
      return sendError(res, 'Watchlist not found', 404);
    }

    return sendSuccess(res, updated, 'Watchlist updated successfully');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Delete a watchlist
// @route   DELETE /api/watchlists/:id
const deleteWatchlist = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await dataService.deleteWatchlist(id);
    if (!deleted) {
      return sendError(res, 'Watchlist not found', 404);
    }
    return sendSuccess(res, { id }, 'Watchlist deleted successfully');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getWatchlists,
  createWatchlist,
  updateWatchlist,
  deleteWatchlist,
};
