const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const stockRoutes = require('./stockRoutes');
const optionRoutes = require('./optionRoutes');
const eventRoutes = require('./eventRoutes');
const newsRoutes = require('./newsRoutes');
const announcementRoutes = require('./announcementRoutes');
const watchlistRoutes = require('./watchlistRoutes');
const alertRoutes = require('./alertRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const notificationRoutes = require('./notificationRoutes');

router.use('/auth', authRoutes);
router.use('/stocks', stockRoutes);
router.use('/options', optionRoutes);
router.use('/events', eventRoutes);
router.use('/news', newsRoutes);
router.use('/announcements', announcementRoutes);
router.use('/watchlists', watchlistRoutes);
router.use('/alerts', alertRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/notifications', notificationRoutes);

module.exports = router;
