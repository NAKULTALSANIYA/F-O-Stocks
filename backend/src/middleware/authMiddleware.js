const jwt = require('jsonwebtoken');
const User = require('../models/User');
const memoryStore = require('../config/dataStore');
const { getDbStatus } = require('../config/db');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    // Provide a guest user context so unauthenticated users can still browse
    req.user = { id: 'guest_user', name: 'Guest Trader', role: 'TRADER', isGuest: true };
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_nse_fno_jwt_key_2026_production');
    const { isConnected } = getDbStatus();

    if (isConnected) {
      req.user = await User.findById(decoded.id).select('-password');
    } else {
      req.user = memoryStore.findById('users', decoded.id) || { id: decoded.id, name: 'Trader User', role: 'TRADER' };
    }

    if (!req.user) {
      req.user = { id: 'guest_user', name: 'Guest Trader', role: 'TRADER', isGuest: true };
    }
    next();
  } catch (err) {
    req.user = { id: 'guest_user', name: 'Guest Trader', role: 'TRADER', isGuest: true };
    next();
  }
};

module.exports = { protect };
