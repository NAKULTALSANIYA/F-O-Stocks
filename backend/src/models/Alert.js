const mongoose = require('mongoose');

const AlertSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false,
  },
  symbol: {
    type: String,
    required: true,
    uppercase: true,
  },
  title: {
    type: String,
    required: true,
  },
  alertType: {
    type: String,
    enum: [
      'RESULTS_DATE',
      'BOARD_MEETING',
      'DIVIDEND',
      'RECORD_DATE',
      'HIGH_IMPACT_NEWS',
      'FO_ELIGIBILITY_CHANGE',
      'OI_SPIKE',
      'PRICE_THRESHOLD',
    ],
    required: true,
  },
  thresholdValue: Number,
  conditionOperator: {
    type: String,
    enum: ['GREATER_THAN', 'LESS_THAN', 'EQUALS', 'TRIGGER_ON_EVENT'],
    default: 'TRIGGER_ON_EVENT',
  },
  frequency: {
    type: String,
    enum: ['ONCE', 'ALWAYS'],
    default: 'ALWAYS',
  },
  active: {
    type: Boolean,
    default: true,
  },
  lastTriggered: Date,
  triggerCount: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.models.Alert || mongoose.model('Alert', AlertSchema);
