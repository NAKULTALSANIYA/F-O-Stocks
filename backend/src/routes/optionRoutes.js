const express = require('express');
const router = express.Router();
const {
  getStraddleScanner,
  getOptionChain,
  getExpiries,
  getOptionSummary,
  getExpiryStatus,
} = require('../controllers/optionController');

router.get('/scanner/straddles', getStraddleScanner);
router.get('/expiry/status', getExpiryStatus);
router.get('/:symbol/chain', getOptionChain);
router.get('/:symbol/expiries', getExpiries);
router.get('/:symbol', getOptionSummary);

module.exports = router;
