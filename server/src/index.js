const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const { rateLimit } = require('express-rate-limit');
const { seedDatabase } = require('./db/seed');
const authRoutes = require('./routes/auth');
const cropRoutes = require('./routes/crops');
const priceTrendRoutes = require('./routes/priceTrends');

const app = express();
const PORT = process.env.PORT || 5000;

if (process.env.TRUST_PROXY !== undefined && process.env.TRUST_PROXY.trim() !== '') {
  const rawTrustProxy = process.env.TRUST_PROXY.trim();
  if (rawTrustProxy === 'true') {
    app.set('trust proxy', true);
  } else if (rawTrustProxy === 'false') {
    app.set('trust proxy', false);
  } else if (/^\d+$/.test(rawTrustProxy)) {
    app.set('trust proxy', Number(rawTrustProxy));
  } else {
    app.set('trust proxy', rawTrustProxy);
  }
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
        'upgrade-insecure-requests': null,
      },
    },
  })
);
app.use(compression());

const rawCorsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
const allowedOrigins = rawCorsOrigin
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
  })
);
app.use(express.json());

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

// Optional demo seed data on startup
if (process.env.SEED_DEMO_DATA === 'true') {
  seedDatabase();
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Local Farmer Market Information System API' });
});

app.use('/api/auth', authRoutes);
app.use('/api', cropRoutes);
app.use('/api/price-trends', priceTrendRoutes);

app.use('/api', (req, res) => {
  return res.status(404).json({ error: 'API endpoint not found.', code: 'NOT_FOUND' });
});

const clientDistDir = path.join(__dirname, '..', '..', 'client', 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
  app.get('*', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) {
      return next();
    }
    return res.sendFile(path.join(clientDistDir, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  console.error(err);
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.', code: 'INVALID_JSON' });
  }
  const status = err && err.status && err.status >= 400 && err.status < 500 ? err.status : 500;
  const errorMessage = status < 500 && err.message ? err.message : 'Internal server error.';
  const code = status < 500 && err.code ? err.code : 'INTERNAL_ERROR';
  return res.status(status).json({ error: errorMessage, code });
});

if (require.main === module) {
  const server = app.listen(PORT, '0.0.0.0', () => {
    const addr = server.address();
    const actualPort = addr && typeof addr === 'object' ? addr.port : PORT;
    console.log(`Server listening on http://0.0.0.0:${actualPort}`);
  });
}

module.exports = app;
