const express = require('express');
const router = express.Router();
const {
  getOptionChain,
  getExpiries,
  getOptionSummary,
} = require('../controllers/optionController');

router.get('/:symbol/chain', getOptionChain);
router.get('/:symbol/expiries', getExpiries);
router.get('/:symbol', getOptionSummary);

module.exports = router;
