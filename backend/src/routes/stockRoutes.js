const express = require('express');
const router = express.Router();
const {
  getAllStocks,
  getStockBySymbol,
  getStocksByCategory,
  searchStocks,
} = require('../controllers/stockController');

router.get('/search', searchStocks);
router.get('/category/:category', getStocksByCategory);
router.get('/:symbol', getStockBySymbol);
router.get('/', getAllStocks);

module.exports = router;
