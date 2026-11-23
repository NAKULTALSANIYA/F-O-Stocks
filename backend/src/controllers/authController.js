const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const memoryStore = require('../config/dataStore');
const { getDbStatus } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/responseFormatter');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'super_secret_nse_fno_jwt_key_2026_production', {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// @desc    Register a new trader/user
// @route   POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return sendError(res, 'Please provide name, email, and password', 400);
    }

    const { isConnected } = getDbStatus();
    if (isConnected) {
      const userExists = await User.findOne({ email: email.toLowerCase() });
      if (userExists) {
        return sendError(res, 'An account with this email already exists', 400);
      }
      const user = await User.create({ name, email, password });
      return sendSuccess(res, {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      }, 'User registered successfully', 201);
    } else {
      const existing = memoryStore.findOne('users', { email: email.toLowerCase() });
      if (existing) {
        return sendError(res, 'An account with this email already exists', 400);
      }
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      const user = memoryStore.create('users', {
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        role: 'TRADER',
      });
      return sendSuccess(res, {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      }, 'User registered successfully', 201);
    }
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return sendError(res, 'Please provide email and password', 400);
    }

    const { isConnected } = getDbStatus();
    let user;

    if (isConnected) {
      user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    } else {
      user = memoryStore.findOne('users', { email: email.toLowerCase() });
    }

    if (!user) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return sendError(res, 'Invalid email or password', 401);
    }

    return sendSuccess(res, {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    }, 'Login successful');
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
const getMe = async (req, res) => {
  try {
    return sendSuccess(res, {
      user: req.user,
      isGuest: Boolean(req.user?.isGuest),
    });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = { register, login, getMe };
