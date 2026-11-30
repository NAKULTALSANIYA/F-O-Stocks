require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { Server } = require('socket.io');

const { connectDB } = require('./src/config/db');
const dataService = require('./src/services/dataService');
const liveMarketService = require('./src/services/liveMarketService');
const apiRoutes = require('./src/routes');
const { errorHandler, notFound } = require('./src/middleware/errorMiddleware');
const CronScheduler = require('./src/jobs/cronScheduler');

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO with CORS
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Attach io to request for route-level emits if needed
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ONLINE',
    service: 'NSE Stock Options Intelligence Platform API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api', apiRoutes);

// Error Handling Middlewares
app.use(notFound);
app.use(errorHandler);

// Real-time Socket.IO Connection Handler
io.on('connection', (socket) => {
  console.log(`[Socket.IO] Trader connected: ${socket.id}`);

  // Send initial live indices snapshot immediately
  socket.emit('market:indices', liveMarketService.getIndices());

  // Channel subscription for individual stock tick streams
  socket.on('subscribe:stock', (symbol) => {
    if (symbol) {
      socket.join(`stock:${symbol.toUpperCase()}`);
      console.log(`[Socket.IO] Client ${socket.id} subscribed to ${symbol.toUpperCase()}`);
    }
  });

  socket.on('unsubscribe:stock', (symbol) => {
    if (symbol) {
      socket.leave(`stock:${symbol.toUpperCase()}`);
    }
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Trader disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5001;

async function startServer() {
  // Connect Database (MongoDB or In-Memory fallback)
  await connectDB();

  // Populate verified seed data
  await dataService.initializeSeedData();

  // Start Cron Scheduler for background sync jobs
  const cronScheduler = new CronScheduler(io);
  cronScheduler.start();

  // Start Live Market Quotes Sync & Streaming
  liveMarketService.startPeriodicSync(dataService, io);

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n❌ [PORT CONFLICT] Port ${PORT} is already in use by another process.`);
      console.error(`💡 Tip: Run 'lsof -ti :${PORT} | xargs kill -9' to free port ${PORT}, or change PORT in backend/.env.\n`);
      process.exit(1);
    } else {
      console.error('[Server Error]', err);
    }
  });

  server.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🚀 NSE Stock Options Intelligence Platform API Online!`);
    console.log(`📡 Server running on http://localhost:${PORT}`);
    console.log(`⚡ Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`=======================================================`);
  });
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('[Unhandled Rejection]', err.message);
});

// Auto-start server when run directly
if (require.main === module) {
  startServer();
}

module.exports = { app, server, startServer };
