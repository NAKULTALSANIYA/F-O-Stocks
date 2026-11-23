const express = require('express');
const router = express.Router();
const {
  getEvents,
  getUpcomingEvents,
  getEventsBySymbol,
} = require('../controllers/eventController');

router.get('/upcoming', getUpcomingEvents);
router.get('/:symbol', getEventsBySymbol);
router.get('/', getEvents);

module.exports = router;
