const mongoose = require('mongoose');

const StatusHistorySchema = new mongoose.Schema({
  previousStatus: String,
  newStatus: String,
  reason: String,
  changedAt: { type: Date, default: Date.now },
}, { _id: false });

const CorporateEventSchema = new mongoose.Schema({
  symbol: {
    type: String,
    required: true,
    uppercase: true,
    index: true,
  },
  companyName: {
    type: String,
    required: true,
  },
  eventCategory: {
    type: String,
    enum: [
      'Quarterly Results',
      'Annual Results',
      'Board Meeting',
      'AGM',
      'EGM',
      'Interim Dividend',
      'Final Dividend',
      'Special Dividend',
      'Bonus Issue',
      'Stock Split',
      'Rights Issue',
      'Mergers & Acquisitions',
      'Material Action',
    ],
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  fiscalPeriod: String, // e.g. Q3 FY27, FY26-27
  announcementDate: {
    type: Date,
    default: Date.now,
  },
  eventDate: {
    type: Date,
    required: true,
    index: true,
  },
  recordDate: Date,
  exDate: Date,
  dividendAmount: Number, // In Rupees
  ratio: String, // e.g. 1:1, 10:1
  officialSource: {
    type: String,
    default: 'NSE Corporate Filing',
  },
  sourceUrl: {
    type: String,
    default: 'https://www.nseindia.com/companies-listing/corporate-filings-announcements',
  },
  verificationStatus: {
    type: String,
    enum: ['Confirmed', 'Tentative / Expected', 'Postponed', 'Cancelled'],
    default: 'Confirmed',
    index: true,
  },
  history: [StatusHistorySchema],
  lastFetched: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

CorporateEventSchema.index({ symbol: 1, eventDate: 1 });
CorporateEventSchema.index({ eventDate: 1, verificationStatus: 1 });

module.exports = mongoose.models.CorporateEvent || mongoose.model('CorporateEvent', CorporateEventSchema);
