const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { db } = require('../db/database');
const {
  authenticateToken,
  resolveFarmerFromRequest,
  COOKIE_NAME,
  getCookieOptions,
  getClearCookieOptions,
  JWT_SECRET,
} = require('../middleware/auth');
const {
  validateBody,
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  passwordUpdateSchema,
} = require('../schemas/validation');

const router = express.Router();

function sanitizePhone(phone) {
  let cleaned = String(phone || '').replace(/[\s-]/g, '');
  if (cleaned.startsWith('+91')) {
    cleaned = cleaned.slice(3);
  } else if (cleaned.startsWith('91') && cleaned.length === 12) {
    cleaned = cleaned.slice(2);
  } else if (cleaned.startsWith('0') && cleaned.length === 11) {
    cleaned = cleaned.slice(1);
  }
  return cleaned;
}

function isValidPhone(phone) {
  return /^\d{10}$/.test(phone);
}

function issueToken(farmer) {
  return jwt.sign(
    { id: farmer.id, phone: farmer.phone, tv: farmer.token_version ?? 1 },
    JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: '7d',
    }
  );
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  validate: { trustProxy: false },
  keyGenerator: (req) => {
    const phone = sanitizePhone(req.body?.phone);
    return `${ipKeyGenerator(req.ip || '')}:${phone || 'unknown'}`;
  },
  handler: (req, res) => {
    return res.status(429).json({
      error: 'Too many login attempts. Please try again after 15 minutes.',
      code: 'RATE_LIMITED',
    });
  },
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  validate: { trustProxy: false },
  handler: (req, res) => {
    return res.status(429).json({
      error: 'Too many registration attempts. Please try again later.',
      code: 'RATE_LIMITED',
    });
  },
});

router.post('/register', registerLimiter, validateBody(registerSchema), (req, res) => {
  const { full_name, market_location, stall_timings, password } = req.validatedBody;
  const phone = sanitizePhone(req.validatedBody.phone);

  if (!isValidPhone(phone)) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit phone number.', code: 'INVALID_PHONE' });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.', code: 'WEAK_PASSWORD' });
  }

  const existing = db.prepare('SELECT id FROM farmers WHERE phone = ?').get(phone);
  if (existing) {
    return res
      .status(409)
      .json({ error: 'A farmer account with this phone number already exists.', code: 'DUPLICATE_PHONE' });
  }

  const password_hash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare(
      `INSERT INTO farmers (full_name, phone, password_hash, market_location, stall_timings)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(full_name, phone, password_hash, market_location, stall_timings);

  const farmerRow = db
    .prepare('SELECT id, full_name, phone, market_location, stall_timings, token_version, created_at FROM farmers WHERE id = ?')
    .get(result.lastInsertRowid);

  const { token_version: _tv, ...farmer } = farmerRow;
  const token = issueToken(farmerRow);
  res.cookie(COOKIE_NAME, token, getCookieOptions());
  return res.status(201).json({ token, farmer });
});

router.post('/login', loginLimiter, validateBody(loginSchema), (req, res) => {
  const phone = sanitizePhone(req.validatedBody.phone);
  const { password } = req.validatedBody;

  if (!isValidPhone(phone)) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit phone number.', code: 'INVALID_PHONE' });
  }

  const farmerRow = db.prepare('SELECT * FROM farmers WHERE phone = ?').get(phone);
  if (!farmerRow || !bcrypt.compareSync(password, farmerRow.password_hash)) {
    return res.status(401).json({ error: 'Invalid phone number or password.', code: 'INVALID_CREDENTIALS' });
  }

  const farmer = {
    id: farmerRow.id,
    full_name: farmerRow.full_name,
    phone: farmerRow.phone,
    market_location: farmerRow.market_location,
    stall_timings: farmerRow.stall_timings,
    created_at: farmerRow.created_at,
  };

  const token = issueToken({ ...farmer, token_version: farmerRow.token_version });
  res.cookie(COOKIE_NAME, token, getCookieOptions());
  return res.json({ token, farmer });
});

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, getClearCookieOptions());
  res.setHeader('Clear-Site-Data', '"cookies"');
  return res.json({ message: 'Logged out successfully.' });
});

router.get('/session', (req, res) => {
  const farmer = resolveFarmerFromRequest(req);
  if (!farmer) {
    return res.json({ authenticated: false, farmer: null });
  }
  return res.json({ authenticated: true, farmer });
});

router.get('/me', authenticateToken, (req, res) => {
  return res.json({ farmer: req.farmer });
});

router.put('/profile', authenticateToken, validateBody(profileUpdateSchema), (req, res) => {
  const full_name = req.validatedBody.full_name ?? req.farmer.full_name;
  const phone = sanitizePhone(req.validatedBody.phone ?? req.farmer.phone);
  const market_location = req.validatedBody.market_location ?? req.farmer.market_location;
  const stall_timings = req.validatedBody.stall_timings ?? req.farmer.stall_timings;

  if (!isValidPhone(phone)) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit phone number.', code: 'INVALID_PHONE' });
  }

  if (phone !== req.farmer.phone) {
    const conflict = db.prepare('SELECT id FROM farmers WHERE phone = ? AND id != ?').get(phone, req.farmer.id);
    if (conflict) {
      return res
        .status(409)
        .json({ error: 'Another farmer is already registered with that phone number.', code: 'DUPLICATE_PHONE' });
    }
  }

  db.prepare(
    `UPDATE farmers
     SET full_name = ?, phone = ?, market_location = ?, stall_timings = ?
     WHERE id = ?`
  ).run(full_name, phone, market_location, stall_timings, req.farmer.id);

  const updated = db
    .prepare('SELECT id, full_name, phone, market_location, stall_timings, created_at FROM farmers WHERE id = ?')
    .get(req.farmer.id);

  return res.json({ farmer: updated });
});

router.put('/password', authenticateToken, validateBody(passwordUpdateSchema), (req, res) => {
  const { current_password, new_password } = req.validatedBody;

  if (new_password.length < 8) {
    return res
      .status(400)
      .json({ error: 'New password must be at least 8 characters.', code: 'WEAK_PASSWORD' });
  }

  const farmerRow = db
    .prepare('SELECT id, phone, password_hash, token_version FROM farmers WHERE id = ?')
    .get(req.farmer.id);
  if (!farmerRow || !bcrypt.compareSync(current_password, farmerRow.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect.', code: 'WRONG_PASSWORD' });
  }

  const newHash = bcrypt.hashSync(new_password, 10);
  const nextTokenVersion = (farmerRow.token_version || 1) + 1;
  db.prepare('UPDATE farmers SET password_hash = ?, token_version = ? WHERE id = ?').run(
    newHash,
    nextTokenVersion,
    req.farmer.id
  );

  const refreshedToken = issueToken({
    id: farmerRow.id,
    phone: farmerRow.phone,
    token_version: nextTokenVersion,
  });
  res.cookie(COOKIE_NAME, refreshedToken, getCookieOptions());
  return res.json({ message: 'Password updated successfully.', token: refreshedToken });
});

module.exports = router;
