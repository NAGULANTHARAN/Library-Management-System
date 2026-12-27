const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const healthRoutes = require('./routes/healthRoutes');
const { startSyncScheduler, stopSyncScheduler } = require('./modules/books/jobs/syncScheduler');

const app = express();

// Trust Render / reverse-proxy headers (X-Forwarded-For) for accurate rate limiting
app.set('trust proxy', 1);

// Security Middleware
app.use(helmet({
  crossOriginResourcePolicy: false,
}));

// CORS Configuration
const normalizeOrigin = (url) => String(url || '').trim().replace(/\/+$/, '');

const envOrigins = [process.env.CLIENT_URL, process.env.ALLOWED_ORIGINS]
  .filter(Boolean)
  .flatMap((value) => value.split(','))
  .map(normalizeOrigin)
  .filter(Boolean);

const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://library-management-system-omega-opal.vercel.app',
  ...envOrigins
]);

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.has(normalizeOrigin(origin))) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Health check & root endpoints (mounted before rate limiter for cron/uptime monitors)
app.use('/health', healthRoutes);
app.use('/api/health', healthRoutes);
app.get('/', (req, res) => {
  res.status(200).json(healthRoutes.getHealthPayload());
});

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: {
    success: false,
    message: 'Too many requests from this IP address, please try again after 15 minutes'
  }
});
app.use('/api', limiter);

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static folder for file uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Mount Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/books', require('./routes/bookRoutes'));
app.use('/api/admin/books', require('./routes/adminBookRoutes'));
app.use('/api/admin/users', require('./routes/adminUserRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/external-books', require('./routes/externalBookRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/members', require('./routes/memberRoutes'));
app.use('/api/wishlist', require('./routes/wishlistRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));

// 404 Route Handler
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `API Route ${req.originalUrl} not found`
  });
});

// Centralized Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Initialize Server & Database
const startServer = async () => {
  await connectDB();
  startSyncScheduler();

  const server = app.listen(PORT, () => {
    console.log(`[LMS Backend Server] Running on http://localhost:${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });

  const shutdown = async () => {
    stopSyncScheduler();
    server.close(async () => {
      await connectDB.disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

startServer();

module.exports = app;
