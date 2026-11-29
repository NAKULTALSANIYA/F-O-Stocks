const express = require('express');
const router = express.Router();
const {
  getAnnouncements,
  getAnnouncementsBySymbol,
  createAnnouncement,
} = require('../controllers/announcementController');

router.get('/:symbol', getAnnouncementsBySymbol);
router.get('/', getAnnouncements);
router.post('/', createAnnouncement);

module.exports = router;
