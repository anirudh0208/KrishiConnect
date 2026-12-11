const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { db } = require('../db/database');
const { authenticateToken, JWT_SECRET } = require('../middleware/auth');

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
  return jwt.sign({ id: farmer.id, phone: farmer.phone }, JWT_SECRET, { expiresIn: '7d' });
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

router.post('/register', registerLimiter, (req, res) => {
  const full_name = String(req.body.full_name || '').trim();
  const phone = sanitizePhone(req.body.phone);
  const market_location = String(req.body.market_location || '').trim();
  const stall_timings = String(req.body.stall_timings || '').trim();
  const password = String(req.body.password || '');

  if (!full_name || !phone || !market_location || !stall_timings || !password) {
    return res.status(400).json({ error: 'All registration fields are required.', code: 'VALIDATION_ERROR' });
  }

  if (full_name.length > 80 || market_location.length > 80 || stall_timings.length > 40) {
    return res.status(400).json({
      error: 'Name and market location must be 80 characters or fewer, and stall timings 40 characters or fewer.',
      code: 'VALIDATION_ERROR',
    });
  }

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

  const farmer = db
    .prepare('SELECT id, full_name, phone, market_location, stall_timings, created_at FROM farmers WHERE id = ?')
    .get(result.lastInsertRowid);

  const token = issueToken(farmer);
  return res.status(201).json({ token, farmer });
});

router.post('/login', loginLimiter, (req, res) => {
  const phone = sanitizePhone(req.body.phone);
  const password = String(req.body.password || '');

  if (!phone || !password) {
    return res.status(400).json({ error: 'Phone number and password are required.', code: 'VALIDATION_ERROR' });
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

  const token = issueToken(farmer);
  return res.json({ token, farmer });
});

router.get('/me', authenticateToken, (req, res) => {
  return res.json({ farmer: req.farmer });
});

router.put('/profile', authenticateToken, (req, res) => {
  const full_name = String(req.body.full_name || req.farmer.full_name).trim();
  const phone = sanitizePhone(req.body.phone || req.farmer.phone);
  const market_location = String(req.body.market_location || req.farmer.market_location).trim();
  const stall_timings = String(req.body.stall_timings || req.farmer.stall_timings).trim();

  if (!full_name || !phone || !market_location || !stall_timings) {
    return res
      .status(400)
      .json({ error: 'Name, phone, market location, and stall timings are required.', code: 'VALIDATION_ERROR' });
  }

  if (full_name.length > 80 || market_location.length > 80 || stall_timings.length > 40) {
    return res.status(400).json({
      error: 'Name and market location must be 80 characters or fewer, and stall timings 40 characters or fewer.',
      code: 'VALIDATION_ERROR',
    });
  }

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

router.put('/password', authenticateToken, (req, res) => {
  const current_password = String(req.body.current_password || '');
  const new_password = String(req.body.new_password || '');

  if (!current_password || !new_password) {
    return res
      .status(400)
      .json({ error: 'Current password and new password are required.', code: 'VALIDATION_ERROR' });
  }

  if (new_password.length < 8) {
    return res
      .status(400)
      .json({ error: 'New password must be at least 8 characters.', code: 'WEAK_PASSWORD' });
  }

  const farmerRow = db.prepare('SELECT id, password_hash FROM farmers WHERE id = ?').get(req.farmer.id);
  if (!farmerRow || !bcrypt.compareSync(current_password, farmerRow.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect.', code: 'WRONG_PASSWORD' });
  }

  const newHash = bcrypt.hashSync(new_password, 10);
  db.prepare('UPDATE farmers SET password_hash = ? WHERE id = ?').run(newHash, req.farmer.id);

  return res.json({ message: 'Password updated successfully.' });
});

module.exports = router;
