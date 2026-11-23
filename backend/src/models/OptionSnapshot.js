const mongoose = require('mongoose');

const OptionSnapshotSchema = new mongoose.Schema({
  symbol: {
    type: String,
    required: true,
    uppercase: true,
    index: true,
  },
  underlyingPrice: {
    type: Number,
    required: true,
  },
  expiryDate: {
    type: String,
    required: true,
  },
  pcr: {
    type: Number,
    default: 1.0,
  },
  maxPain: Number,
  totalCallOI: Number,
  totalPutOI: Number,
  highestCallOIStrike: Number,
  highestPutOIStrike: Number,
  atmStrike: Number,
  ivAtm: Number,
  providerStatus: {
    type: String,
    enum: ['LIVE_CONNECTED', 'DEMO_MODE_NOT_CONNECTED', 'FALLBACK_FEED'],
    default: 'DEMO_MODE_NOT_CONNECTED',
  },
  providerName: {
    type: String,
    default: 'Built-in Verified F&O Engine',
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.models.OptionSnapshot || mongoose.model('OptionSnapshot', OptionSnapshotSchema);
