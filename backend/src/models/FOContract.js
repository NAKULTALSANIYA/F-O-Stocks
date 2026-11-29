const mongoose = require('mongoose');

const FOContractSchema = new mongoose.Schema({
  symbol: {
    type: String,
    required: true,
    uppercase: true,
    index: true,
  },
  expiryDate: {
    type: String, // YYYY-MM-DD
    required: true,
    index: true,
  },
  strikePrice: {
    type: Number,
    required: true,
    index: true,
  },
  optionType: {
    type: String,
    enum: ['CE', 'PE'],
    required: true,
  },
  ltp: {
    type: Number,
    required: true,
  },
  change: {
    type: Number,
    default: 0,
  },
  pChange: {
    type: Number,
    default: 0,
  },
  volume: {
    type: Number,
    default: 0,
  },
  openInterest: {
    type: Number,
    default: 0,
  },
  changeOI: {
    type: Number,
    default: 0,
  },
  impliedVolatility: {
    type: Number,
    default: 0,
  },
  delta: {
    type: Number,
    default: 0,
  },
  theta: {
    type: Number,
    default: 0,
  },
  gamma: {
    type: Number,
    default: 0,
  },
  vega: {
    type: Number,
    default: 0,
  },
  bidPrice: Number,
  askPrice: Number,
  inTheMoney: {
    type: Boolean,
    default: false,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  lastUpdated: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

FOContractSchema.index({ symbol: 1, expiryDate: 1, strikePrice: 1, optionType: 1 }, { unique: true });
// Native MongoDB TTL index: Automatically purges option contracts after expiry date/time passes
FOContractSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.models.FOContract || mongoose.model('FOContract', FOContractSchema);
