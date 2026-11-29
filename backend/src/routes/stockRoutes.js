const express = require('express');
const router = express.Router();
const {
  getAllStocks,
  getStockBySymbol,
  getStocksByCategory,
  searchStocks,
  getUniverseStatus,
  addStock,
  verifyUniverse,
} = require('../controllers/stockController');

router.get('/universe/status', getUniverseStatus);
router.post('/universe/verify', verifyUniverse);
router.get('/search', searchStocks);
router.get('/category/:category', getStocksByCategory);
router.get('/:symbol', getStockBySymbol);
router.get('/', getAllStocks);
router.post('/', addStock);

module.exports = router;
