const express = require('express');
const router = express.Router();

const stockRoutes = require('./stockRoutes');
const optionRoutes = require('./optionRoutes');
const eventRoutes = require('./eventRoutes');
const newsRoutes = require('./newsRoutes');
const announcementRoutes = require('./announcementRoutes');
const alertRoutes = require('./alertRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const notificationRoutes = require('./notificationRoutes');
const marketRoutes = require('./marketRoutes');

router.use('/stocks', stockRoutes);
router.use('/options', optionRoutes);
router.use('/events', eventRoutes);
router.use('/news', newsRoutes);
router.use('/announcements', announcementRoutes);
router.use('/alerts', alertRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/notifications', notificationRoutes);
router.use('/market', marketRoutes);

module.exports = router;
