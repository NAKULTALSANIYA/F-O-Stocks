const mongoose = require('mongoose');

const AnnouncementSchema = new mongoose.Schema({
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
  headline: {
    type: String,
    required: true,
  },
  details: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    enum: [
      'Financial Results',
      'Board Meeting Outcome',
      'Regulatory Disclosure',
      'Order Win / Contract',
      'Management Change',
      'Dividend Declaration',
      'General Announcement',
      'Corporate Action',
      'Major Agreement',
    ],
    default: 'General Announcement',
    index: true,
  },
  filingDate: {
    type: Date,
    default: Date.now,
    index: true,
  },
  exchange: {
    type: String,
    enum: ['NSE', 'BSE', 'BOTH'],
    default: 'NSE',
  },
  attachmentUrl: String,
  source: {
    type: String,
    default: 'NSE Corporate Announcements (Regulation 30)',
  },
  sourceUrl: {
    type: String,
    default: 'https://www.nseindia.com/companies-listing/corporate-filings-announcements',
  },
  verificationHash: {
    type: String,
    index: true,
  },
  verifiedAt: {
    type: Date,
    default: Date.now,
  },
  authenticityScore: {
    type: Number,
    default: 100,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.models.Announcement || mongoose.model('Announcement', AnnouncementSchema);
