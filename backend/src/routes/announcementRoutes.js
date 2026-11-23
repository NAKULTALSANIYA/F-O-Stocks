const express = require('express');
const router = express.Router();
const {
  getAnnouncements,
  getAnnouncementsBySymbol,
} = require('../controllers/announcementController');

router.get('/:symbol', getAnnouncementsBySymbol);
router.get('/', getAnnouncements);

module.exports = router;
