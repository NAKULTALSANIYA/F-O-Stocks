const express = require('express');
const router = express.Router();
const {
  getNews,
  getImportantNews,
  getNewsBySymbol,
} = require('../controllers/newsController');

router.get('/important', getImportantNews);
router.get('/:symbol', getNewsBySymbol);
router.get('/', getNews);

module.exports = router;
