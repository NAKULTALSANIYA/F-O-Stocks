const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false,
  },
  alertId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Alert',
  },
  symbol: {
    type: String,
    uppercase: true,
  },
  title: {
    type: String,
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['ALERT', 'SYSTEM', 'EVENT', 'NEWS', 'SYNC'],
    default: 'ALERT',
  },
  severity: {
    type: String,
    enum: ['INFO', 'SUCCESS', 'WARNING', 'CRITICAL'],
    default: 'INFO',
  },
  read: {
    type: Boolean,
    default: false,
  },
  actionUrl: String,
}, {
  timestamps: true,
});

NotificationSchema.index({ read: 1, createdAt: -1 });

module.exports = mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
