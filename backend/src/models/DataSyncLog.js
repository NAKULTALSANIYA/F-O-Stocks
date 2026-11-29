const mongoose = require('mongoose');

const DataSyncLogSchema = new mongoose.Schema({
  jobName: {
    type: String,
    required: true,
  },
  provider: {
    type: String,
    required: true,
  },
  startTime: {
    type: Date,
    default: Date.now,
  },
  completionTime: Date,
  durationMs: Number,
  recordsFetched: {
    type: Number,
    default: 0,
  },
  recordsUpdated: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    enum: ['SUCCESS', 'PARTIAL', 'FAILED'],
    default: 'SUCCESS',
  },
  syncErrors: [String],
  executedBy: {
    type: String,
    enum: ['CRON_SCHEDULER', 'MANUAL_TRIGGER', 'SYSTEM_BOOT', 'EXPIRY_SERVICE'],
    default: 'CRON_SCHEDULER',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.models.DataSyncLog || mongoose.model('DataSyncLog', DataSyncLogSchema);
