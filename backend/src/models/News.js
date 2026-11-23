const mongoose = require('mongoose');

const NewsSchema = new mongoose.Schema({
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
  summary: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    enum: [
      'Earnings & Financial Results',
      'Major Contracts & Orders',
      'Mergers & Acquisitions',
      'Management Changes',
      'Regulatory & SEBI',
      'Government Policy',
      'Legal & Tax Proceedings',
      'Business Expansion',
      'Debt & Fundraising',
      'General Company News',
    ],
    default: 'General Company News',
    index: true,
  },
  publisher: {
    type: String,
    required: true,
  },
  originalUrl: {
    type: String,
    required: true,
  },
  publishedAt: {
    type: Date,
    required: true,
    index: true,
  },
  fetchedAt: {
    type: Date,
    default: Date.now,
  },
  impact: {
    type: String,
    enum: ['High', 'Medium', 'Low'],
    default: 'Medium',
    index: true,
  },
  sentiment: {
    type: String,
    enum: ['Positive', 'Negative', 'Neutral'],
    default: 'Neutral',
    index: true,
  },
  sentimentScore: {
    type: Number, // -1.0 to 1.0
    default: 0,
  },
  isAIGeneratedSentiment: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

NewsSchema.index({ symbol: 1, publishedAt: -1 });
NewsSchema.index({ impact: 1, publishedAt: -1 });

module.exports = mongoose.models.News || mongoose.model('News', NewsSchema);
