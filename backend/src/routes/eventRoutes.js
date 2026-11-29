const express = require('express');
const router = express.Router();
const {
  getEvents,
  getUpcomingEvents,
  getEventsBySymbol,
  createEvent,
  updateEvent,
  deleteEvent,
  triggerSync,
  getAuditReport,
} = require('../controllers/eventController');

router.get('/upcoming', getUpcomingEvents);
router.get('/audit', getAuditReport);
router.post('/sync', triggerSync);
router.get('/:symbol', getEventsBySymbol);
router.get('/', getEvents);
router.post('/', createEvent);
router.put('/:id', updateEvent);
router.delete('/:id', deleteEvent);

module.exports = router;
