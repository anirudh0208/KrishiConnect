const jwt = require('jsonwebtoken');
const { db } = require('../db/database');
const { validateEnv } = require('../config/env');

const COOKIE_NAME = 'kc_token';
const { jwtSecret: JWT_SECRET } = validateEnv();

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function getClearCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  };
}

function extractToken(req) {
  const cookieToken = req.cookies?.[COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.trim() !== '') {
    return cookieToken.trim();
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    return bearer || null;
  }
  return null;
}

function authenticateToken(req, res, next) {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.', code: 'AUTH_REQUIRED' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    const row = db
      .prepare('SELECT id, full_name, phone, market_location, stall_timings, token_version, created_at FROM farmers WHERE id = ?')
      .get(payload.id);

    if (!row) {
      return res.status(401).json({ error: 'Farmer account not found.', code: 'AUTH_USER_NOT_FOUND' });
    }

    if (!Number.isInteger(payload.tv) || payload.tv !== row.token_version) {
      return res.status(401).json({ error: 'Invalid or expired session token.', code: 'AUTH_INVALID_TOKEN' });
    }

    const { token_version: _tv, ...farmer } = row;
    req.farmer = farmer;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token.', code: 'AUTH_INVALID_TOKEN' });
  }
}

function resolveFarmerFromRequest(req) {
  const token = extractToken(req);
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    const row = db
      .prepare('SELECT id, full_name, phone, market_location, stall_timings, token_version, created_at FROM farmers WHERE id = ?')
      .get(payload.id);
    if (!row || !Number.isInteger(payload.tv) || payload.tv !== row.token_version) {
      return null;
    }
    const { token_version: _tv, ...farmer } = row;
    return farmer;
  } catch {
    return null;
  }
}

module.exports = {
  authenticateToken,
  resolveFarmerFromRequest,
  COOKIE_NAME,
  getCookieOptions,
  getClearCookieOptions,
  JWT_SECRET,
};
