const express = require('express');
const router = express.Router();
const dataService = require('../services/dataService');
const { sendSuccess, sendError } = require('../utils/responseFormatter');

// @desc    Get user notifications
// @route   GET /api/notifications
router.get('/', async (req, res) => {
  try {
    const notifications = await dataService.getNotifications();
    return sendSuccess(res, notifications);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
});

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
router.put('/:id/read', async (req, res) => {
  try {
    const updated = await dataService.markNotificationRead(req.params.id);
    return sendSuccess(res, updated);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
});

module.exports = router;
