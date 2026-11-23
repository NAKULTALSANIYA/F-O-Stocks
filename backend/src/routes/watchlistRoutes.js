const express = require('express');
const router = express.Router();
const {
  getWatchlists,
  createWatchlist,
  updateWatchlist,
  deleteWatchlist,
} = require('../controllers/watchlistController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.route('/')
  .get(getWatchlists)
  .post(createWatchlist);

router.route('/:id')
  .put(updateWatchlist)
  .delete(deleteWatchlist);

module.exports = router;
