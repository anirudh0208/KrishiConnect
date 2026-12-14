const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const { rateLimit } = require('express-rate-limit');

const { validateEnv } = require('./config/env');
const { logger, httpLogger } = require('./utils/logger');
const { db, DB_PATH, closeDatabase } = require('./db/database');
const { seedReferenceData } = require('./db/referenceData');
const { seedDatabase } = require('./db/seed');
const { createCsrfOriginMiddleware } = require('./middleware/csrf');
const authRoutes = require('./routes/auth');
const cropRoutes = require('./routes/crops');
const priceTrendRoutes = require('./routes/priceTrends');

const envConfig = validateEnv();
const app = express();
const PORT = envConfig.port;

if (envConfig.trustProxy !== undefined) {
  app.set('trust proxy', envConfig.trustProxy);
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'default-src': ["'self'"],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
        'img-src': ["'self'", 'data:'],
        'connect-src': ["'self'"],
        'script-src': ["'self'"],
        'worker-src': ["'self'"],
        'manifest-src': ["'self'"],
        'object-src': ["'none'"],
        'base-uri': ["'none'"],
        'frame-ancestors': ["'none'"],
        'upgrade-insecure-requests': null,
      },
    },
    frameguard: { action: 'deny' },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    crossOriginResourcePolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)');
  next();
});

app.use(compression());
app.use(httpLogger);

app.use(
  cors({
    origin: envConfig.allowedOrigins,
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  validate: { trustProxy: false },
  handler: (req, res) => {
    return res.status(429).json({
      error: 'Too many requests. Please try again later.',
      code: 'RATE_LIMITED',
    });
  },
});

app.use('/api', apiLimiter);
app.use('/api', createCsrfOriginMiddleware(envConfig.allowedOrigins));

// Never auto-seed demo farmers or listings via SEED_DEMO_DATA in production; seeding is strictly manual via CLI
if (envConfig.nodeEnv === 'production' && process.env.SEED_DEMO_DATA === 'true') {
  logger.warn('SEED_DEMO_DATA=true is ignored in production mode. Run CLI seeding manually if intended.');
} else if (envConfig.nodeEnv !== 'production' && process.env.SEED_DEMO_DATA === 'true') {
  seedDatabase();
}

// Explicit opt-in for ephemeral filesystems (e.g. Render free tier): seed catalog, markets, sample crops, and price_reports when crops table is empty
if (process.env.AUTO_SEED_ON_EMPTY === 'true') {
  const existingCrops = db.prepare('SELECT COUNT(*) AS count FROM crops').get();
  if (existingCrops.count === 0) {
    seedReferenceData(db);
    const seedResult = seedDatabase({ allowGeneratedPassword: true, forceOnEmptyCrops: true });
    logger.info({ seedResult }, 'Auto-seeded empty database on startup');
  }
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Local Farmer Market Information System API',
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

app.get('/api/ready', (req, res) => {
  try {
    if (!db.open) {
      return res.status(503).json({
        status: 'not_ready',
        code: 'DB_UNAVAILABLE',
        error: 'Database connection is closed.',
      });
    }

    const journalMode = db.pragma('journal_mode', { simple: true });
    const row = db.prepare('SELECT 1 AS ok').get();
    db.exec('BEGIN IMMEDIATE; ROLLBACK;');

    if (DB_PATH !== ':memory:' && String(journalMode).toLowerCase() !== 'wal') {
      return res.status(503).json({
        status: 'not_ready',
        code: 'DB_NOT_WAL',
        error: 'Database is not operating in WAL mode.',
      });
    }

    return res.json({
      status: 'ready',
      db: {
        open: true,
        readable: row?.ok === 1,
        writable: true,
        journalMode,
      },
    });
  } catch (err) {
    logger.error({ err, requestId: req.id }, 'Readiness check failed');
    return res.status(503).json({
      status: 'not_ready',
      code: 'DB_UNAVAILABLE',
      error: 'Database readiness check failed.',
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api', cropRoutes);
app.use('/api/price-trends', priceTrendRoutes);

app.use('/api', (req, res) => {
  return res.status(404).json({ error: 'API endpoint not found.', code: 'NOT_FOUND' });
});

const clientDistDir = path.join(__dirname, '..', '..', 'client', 'dist');
if (envConfig.nodeEnv === 'production' && fs.existsSync(clientDistDir)) {
  const assetsDir = path.join(clientDistDir, 'assets');
  const noCacheFiles = new Set(['index.html', 'sw.js', 'registerSW.js', 'manifest.webmanifest']);

  app.use(
    express.static(clientDistDir, {
      etag: true,
      lastModified: true,
      setHeaders: (res, filePath) => {
        const baseName = path.basename(filePath);
        if (filePath.startsWith(assetsDir + path.sep)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (noCacheFiles.has(baseName)) {
          res.setHeader('Cache-Control', 'no-cache');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=86400');
        }
      },
    })
  );

  app.get('*', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) {
      return next();
    }
    res.setHeader('Cache-Control', 'no-cache');
    return res.sendFile(path.join(clientDistDir, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  logger.error({ err, requestId: req.id }, 'Unhandled request error');

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON request body.',
      code: 'INVALID_JSON',
      requestId: req.id,
    });
  }

  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Request payload is too large.',
      code: 'PAYLOAD_TOO_LARGE',
      requestId: req.id,
    });
  }

  const status = err && err.status && err.status >= 400 && err.status < 500 ? err.status : 500;
  const errorMessage = status < 500 && err.message ? err.message : 'Internal server error.';
  const code = status < 500 && err.code ? err.code : 'INTERNAL_ERROR';

  return res.status(status).json({
    error: errorMessage,
    code,
    requestId: req.id,
  });
});

let shutdownPromise = null;

function gracefulShutdown(signal, activeServer, { exit = true } = {}) {
  if (shutdownPromise) return shutdownPromise;
  logger.info({ signal }, 'Received shutdown signal');

  shutdownPromise = new Promise((resolve) => {
    const forceTimer = setTimeout(() => {
      logger.error({ signal }, 'Forced shutdown after timeout');
      if (exit) process.exit(1);
      resolve();
    }, 10000);
    forceTimer.unref();

    const finish = () => {
      try {
        closeDatabase();
        logger.info({ signal }, 'SQLite WAL checkpointed and connection closed');
      } catch (err) {
        logger.error({ err, signal }, 'Failed to close database cleanly');
      } finally {
        clearTimeout(forceTimer);
        if (exit) process.exit(0);
        resolve();
      }
    };

    if (activeServer && typeof activeServer.close === 'function') {
      activeServer.close((err) => {
        if (err) {
          logger.error({ err, signal }, 'Error closing HTTP server');
        }
        finish();
      });
    } else {
      finish();
    }
  });

  return shutdownPromise;
}

if (require.main === module) {
  const server = app.listen(PORT, '0.0.0.0', () => {
    const addr = server.address();
    const actualPort = addr && typeof addr === 'object' ? addr.port : PORT;
    logger.info({ port: actualPort, env: envConfig.nodeEnv }, `Server listening on http://0.0.0.0:${actualPort}`);
  });

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM', server));
  process.on('SIGINT', () => gracefulShutdown('SIGINT', server));
}

module.exports = app;
module.exports.gracefulShutdown = gracefulShutdown;
