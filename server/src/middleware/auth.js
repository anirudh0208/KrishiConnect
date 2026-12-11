const jwt = require('jsonwebtoken');
const { db } = require('../db/database');

const JWT_SECRET = process.env.JWT_SECRET;

if (process.env.NODE_ENV !== 'test') {
  if (!JWT_SECRET || JWT_SECRET.length < 32 || JWT_SECRET.includes('replace-with')) {
    throw new Error(
      'Invalid JWT_SECRET: JWT_SECRET must be set, at least 32 characters long, and must not contain "replace-with".'
    );
  }
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.', code: 'AUTH_REQUIRED' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const farmer = db
      .prepare('SELECT id, full_name, phone, market_location, stall_timings, created_at FROM farmers WHERE id = ?')
      .get(payload.id);

    if (!farmer) {
      return res.status(401).json({ error: 'Farmer account not found.', code: 'AUTH_USER_NOT_FOUND' });
    }

    req.farmer = farmer;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token.', code: 'AUTH_INVALID_TOKEN' });
  }
}

module.exports = {
  authenticateToken,
  JWT_SECRET,
};
