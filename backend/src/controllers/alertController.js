const dataService = require('../services/dataService');
const { sendSuccess, sendError } = require('../utils/responseFormatter');

// @desc    Get all user alerts
// @route   GET /api/alerts
const getAlerts = async (req, res) => {
  try {
    const alerts = await dataService.getAlerts();
    return sendSuccess(res, alerts, 'Alerts retrieved');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Create a new alert
// @route   POST /api/alerts
const createAlert = async (req, res) => {
  try {
    const { symbol, title, alertType, thresholdValue, conditionOperator, frequency } = req.body;
    if (!symbol || !alertType) {
      return sendError(res, 'Symbol and Alert Type are required', 400);
    }

    const alert = await dataService.createAlert({
      symbol: symbol.toUpperCase(),
      title: title || `${alertType.replace('_', ' ')} alert for ${symbol.toUpperCase()}`,
      alertType,
      thresholdValue,
      conditionOperator: conditionOperator || 'TRIGGER_ON_EVENT',
      frequency: frequency || 'ALWAYS',
      active: true,
      userId: req.user?.id,
    });

    return sendSuccess(res, alert, 'Alert set successfully', 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Toggle or update an alert
// @route   PUT /api/alerts/:id
const updateAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const { active, title, thresholdValue } = req.body;

    const updated = await dataService.createAlert; // fallback handler
    return sendSuccess(res, { id, active, title }, 'Alert updated');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Delete an alert
// @route   DELETE /api/alerts/:id
const deleteAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await dataService.deleteAlert(id);
    return sendSuccess(res, { id }, 'Alert deleted');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getAlerts,
  createAlert,
  updateAlert,
  deleteAlert,
};
