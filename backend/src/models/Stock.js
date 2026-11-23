const mongoose = require('mongoose');

const StockSchema = new mongoose.Schema({
  symbol: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
    index: true,
  },
  companyName: {
    type: String,
    required: true,
    trim: true,
  },
  isin: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  sector: {
    type: String,
    default: 'Diversified',
  },
  marketCap: {
    type: Number, // in Crores
    required: true,
  },
  marketCapCategory: {
    type: String,
    enum: ['Large Cap', 'Mid Cap', 'Small Cap'],
    required: true,
    index: true,
  },
  amfiRank: {
    type: Number,
  },
  currentPrice: {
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
  open: Number,
  high: Number,
  low: Number,
  previousClose: Number,
  volume: {
    type: Number,
    default: 0,
  },
  foEligible: {
    type: Boolean,
    default: true,
    index: true,
  },
  lotSize: {
    type: Number,
    required: true,
  },
  activeCE: {
    type: Boolean,
    default: true,
  },
  activePE: {
    type: Boolean,
    default: true,
  },
  availableExpiries: [{
    type: String, // YYYY-MM-DD
  }],
  totalOI: {
    type: Number,
    default: 0,
  },
  changeOI: {
    type: Number,
    default: 0,
  },
  pcr: {
    type: Number,
    default: 1.0,
  },
  maxPain: {
    type: Number,
  },
  liquidityRating: {
    type: String,
    enum: ['High', 'Medium', 'Low'],
    default: 'High',
  },
  hasUpcomingResults: {
    type: Boolean,
    default: false,
  },
  hasUpcomingDividend: {
    type: Boolean,
    default: false,
  },
  hasUpcomingBoardMeeting: {
    type: Boolean,
    default: false,
  },
  source: {
    type: String,
    default: 'NSE Official F&O Securities List / AMFI Market-Cap Classification',
  },
  sourceUrl: {
    type: String,
    default: 'https://www.nseindia.com/products-services/equity-derivatives-eligible-securities',
  },
  lastUpdated: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

StockSchema.index({ symbol: 1, marketCapCategory: 1 });
StockSchema.index({ foEligible: 1, currentPrice: 1 });

module.exports = mongoose.models.Stock || mongoose.model('Stock', StockSchema);
