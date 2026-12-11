const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { db, ALLOWED_UNITS, normaliseCropKey } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');
const { todayIST, addDaysIST } = require('../utils/dates');

const router = express.Router();

const contactLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  validate: { trustProxy: false },
  handler: (req, res) => {
    return res.status(429).json({
      error: 'Too many contact lookups. Please wait a minute and try again.',
      code: 'RATE_LIMITED',
    });
  },
});

const VALID_STATUSES = ['Available', 'Limited Stock', 'Sold Out'];
const DEFAULT_STALE_HIDE_DAYS = 14;

function getStaleHideDays() {
  const raw = process.env.STALE_HIDE_DAYS;
  if (raw !== undefined && raw.trim() !== '') {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  return DEFAULT_STALE_HIDE_DAYS;
}
const VALID_CATEGORIES = [
  'Vegetables',
  'Fruits',
  'Grains & Pulses',
  'Coffee & Plantation',
  'Leafy Greens',
  'Spices & Herbs',
];

const CROP_WITH_FARMER_SELECT = `
  SELECT
    c.id,
    c.farmer_id,
    c.catalog_key,
    c.crop_name,
    c.category,
    c.price,
    c.unit,
    c.quantity,
    c.status,
    c.harvest_date,
    c.market_location,
    c.description,
    c.updated_at,
    f.full_name AS farmer_name,
    f.stall_timings AS stall_timings,
    cat.name_en AS catalog_name_en,
    cat.name_kn AS name_kn,
    m.name_kn AS market_name_kn
  FROM crops c
  JOIN farmers f ON f.id = c.farmer_id
  LEFT JOIN crop_catalog cat ON cat.key = c.catalog_key
  LEFT JOIN markets m ON m.name_en = c.market_location
`;

function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, '\\$&');
}

function toIsoUtc(ts) {
  if (!ts) return null;
  const str = String(ts).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(str)) {
    return `${str.replace(' ', 'T')}Z`;
  }
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? str : parsed.toISOString();
}

function formatCropRow(row) {
  if (!row) return null;
  return {
    ...row,
    updated_at: toIsoUtc(row.updated_at),
  };
}

function isStaleListing(updatedAt) {
  const timestamp = Date.parse(toIsoUtc(updatedAt));
  return !Number.isNaN(timestamp) && timestamp < Date.now() - getStaleHideDays() * 86400000;
}

function isValidCalendarDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function isValidHarvestDate(dateStr) {
  if (!isValidCalendarDate(dateStr)) return false;
  const today = todayIST();
  const minDate = addDaysIST(today, -365);
  return dateStr >= minDate && dateStr <= today;
}

function normalizeStockState({ quantity, status }) {
  const numQty = Number(quantity);
  if (status === 'Sold Out' || !Number.isFinite(numQty) || numQty <= 0) {
    return { quantity: 0, status: 'Sold Out' };
  }
  const nextStatus = status === 'Limited Stock' ? 'Limited Stock' : 'Available';
  return { quantity: numQty, status: nextStatus };
}

function computeMedian(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

function checkPriceOutlier({ catalog_key, crop_name, unit, price, confirm_price }) {
  if (confirm_price === true) {
    return null;
  }

  const crop_key = catalog_key || normaliseCropKey(crop_name);
  const cutoff = addDaysIST(todayIST(), -14);
  const rows = db
    .prepare(
      `SELECT farmer_id, price
       FROM price_reports
       WHERE crop_key = ? AND unit = ? AND reported_date >= ?`
    )
    .all(crop_key, unit, cutoff);

  const distinctFarmers = new Set(rows.map((r) => r.farmer_id).filter((id) => id !== null));
  if (rows.length < 3 || distinctFarmers.size < 2) {
    return null;
  }

  const median = computeMedian(rows.map((r) => Number(r.price)));
  if (median > 0 && (price > median * 3 || price < median / 3)) {
    const roundedMedian = Number(median.toFixed(2));
    return {
      median: roundedMedian,
      message: `Typical price is ₹${roundedMedian} per ${unit}. Submitted price ₹${price} looks unusual.`,
    };
  }

  return null;
}

function upsertPriceReport({ farmer_id, catalog_key, crop_name, market_location, unit, price }) {
  const reported_date = todayIST();
  const crop_key = catalog_key || normaliseCropKey(crop_name);
  db.prepare(
    `INSERT INTO price_reports (
       farmer_id, crop_key, crop_name, market_location, unit, price, reported_date, source
     ) VALUES (?, ?, ?, ?, ?, ?, ?, 'farmer')
     ON CONFLICT(farmer_id, crop_key, market_location, unit, reported_date)
     DO UPDATE SET
       crop_name = excluded.crop_name,
       price = excluded.price,
       source = excluded.source`
  ).run(farmer_id, crop_key, crop_name, market_location, unit, price, reported_date);
}

function resolveCropFields(body, existing = null) {
  const hasCatalogKeyProp = Object.hasOwn(body, 'catalog_key');
  const rawCatalogKey = hasCatalogKeyProp && body.catalog_key !== null
    ? String(body.catalog_key).trim()
    : '';
  const isExplicitOther =
    body.catalog_key === null ||
    rawCatalogKey === '' ||
    rawCatalogKey === '__other__' ||
    rawCatalogKey.toLowerCase() === 'other';

  const bodyUnit = body.unit !== undefined && String(body.unit).trim() !== ''
    ? String(body.unit).trim()
    : null;

  if (hasCatalogKeyProp && !isExplicitOther) {
    const catalogRow = db
      .prepare('SELECT key, name_en, category, default_unit FROM crop_catalog WHERE key = ?')
      .get(rawCatalogKey);
    if (!catalogRow) {
      return { error: 'Invalid catalog crop key.', code: 'VALIDATION_ERROR' };
    }
    const unit = bodyUnit || (existing && existing.catalog_key === catalogRow.key ? existing.unit : catalogRow.default_unit);
    return {
      catalog_key: catalogRow.key,
      crop_name: catalogRow.name_en,
      category: catalogRow.category,
      unit,
    };
  }

  if (existing && !hasCatalogKeyProp) {
    const incomingCropName = body.crop_name !== undefined ? String(body.crop_name).trim() : existing.crop_name;
    const sameCropName = incomingCropName === existing.crop_name;
    if (existing.catalog_key && sameCropName) {
      return {
        catalog_key: existing.catalog_key,
        crop_name: existing.crop_name,
        category: existing.category,
        unit: bodyUnit || existing.unit,
      };
    }
    return {
      catalog_key: null,
      crop_name: incomingCropName,
      category: body.category !== undefined ? String(body.category).trim() : existing.category,
      unit: bodyUnit || existing.unit,
    };
  }

  return {
    catalog_key: null,
    crop_name: String(body.crop_name !== undefined ? body.crop_name : existing?.crop_name || '').trim(),
    category: String(body.category !== undefined ? body.category : existing?.category || '').trim(),
    unit: bodyUnit || existing?.unit || 'kg',
  };
}

function resolveMarketLocation(body, { existing = null, fallbackLocation = '' } = {}) {
  if (existing && body.market_location === undefined) {
    return { market_location: existing.market_location };
  }

  const rawLocation = body.market_location !== undefined ? body.market_location : fallbackLocation;
  const market_location = String(rawLocation || '').trim();
  if (!market_location) {
    return { error: 'Market location is required.', code: 'VALIDATION_ERROR' };
  }
  if (market_location.length > 80) {
    return {
      error: 'Input exceeds maximum length (crop name 60, market location 80, description 300).',
      code: 'VALIDATION_ERROR',
    };
  }

  const isOther =
    body.market_is_other === true ||
    body.other_market === true ||
    body.is_other_market === true;

  const knownMarket = db
    .prepare('SELECT name_en FROM markets WHERE name_en = ?')
    .get(market_location);

  if (knownMarket || isOther) {
    return { market_location };
  }

  return {
    error: 'Market location must match a listed market or be marked as Other.',
    code: 'VALIDATION_ERROR',
  };
}

// Public: reference catalog for crops and markets
router.get('/reference', (req, res) => {
  const crops = db
    .prepare(
      'SELECT key, name_en, name_kn, category, default_unit, aliases FROM crop_catalog ORDER BY name_en ASC'
    )
    .all();
  const markets = db
    .prepare('SELECT id, name_en, name_kn, district FROM markets ORDER BY name_en ASC')
    .all();
  return res.json({ crops, markets });
});

// Public: list all crops with filtering and sorting
router.get('/crops', (req, res) => {
  const { search, category, location, inStockOnly, sort, includeStale } = req.query;
  const showStale = includeStale === 'true';
  const staleCutoffIso = new Date(Date.now() - getStaleHideDays() * 86400000).toISOString();

  const conditions = [];
  const params = [];

  if (!showStale) {
    conditions.push('julianday(c.updated_at) >= julianday(?)');
    params.push(staleCutoffIso);
  }

  if (search && String(search).trim()) {
    const term = `%${escapeLike(String(search).trim())}%`;
    conditions.push(
      "(c.crop_name LIKE ? ESCAPE '\\' OR f.full_name LIKE ? ESCAPE '\\' OR c.market_location LIKE ? ESCAPE '\\' OR COALESCE(cat.name_kn, '') LIKE ? ESCAPE '\\' OR COALESCE(cat.aliases, '') LIKE ? ESCAPE '\\' OR COALESCE(m.name_kn, '') LIKE ? ESCAPE '\\')"
    );
    params.push(term, term, term, term, term, term);
  }

  if (category && category !== 'All') {
    conditions.push('c.category = ?');
    params.push(category);
  }

  if (location && location !== 'All') {
    conditions.push('c.market_location = ?');
    params.push(location);
  }

  if (inStockOnly === 'true') {
    conditions.push("c.status != 'Sold Out'");
  }

  let orderBy = 'c.updated_at DESC, c.id DESC';
  if (sort === 'price_asc') {
    orderBy = 'c.price ASC, c.id DESC';
  } else if (sort === 'price_desc') {
    orderBy = 'c.price DESC, c.id DESC';
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const query = `${CROP_WITH_FARMER_SELECT} ${whereClause} ORDER BY ${orderBy}`;

  const crops = db.prepare(query).all(...params).map(formatCropRow);
  const locationWhere = showStale ? '' : 'WHERE julianday(updated_at) >= julianday(?)';
  const locationParams = showStale ? [] : [staleCutoffIso];
  const locations = db
    .prepare(`SELECT DISTINCT market_location FROM crops ${locationWhere} ORDER BY market_location ASC`)
    .all(...locationParams)
    .map((r) => r.market_location);

  return res.json({ crops, locations });
});

// Public: per-crop market rate summary (one entry per crop_key + unit)
router.get('/market-rates', (req, res) => {
  const { category, market, includeStale } = req.query;

  const conditions = ["c.status != 'Sold Out'"];
  const params = [];

  if (includeStale !== 'true') {
    conditions.push('julianday(c.updated_at) >= julianday(?)');
    params.push(new Date(Date.now() - getStaleHideDays() * 86400000).toISOString());
  }

  if (category && String(category) !== 'All') {
    conditions.push('c.category = ?');
    params.push(String(category));
  }

  if (market && String(market) !== 'All') {
    conditions.push('c.market_location = ?');
    params.push(String(market));
  }

  const listings = db
    .prepare(`${CROP_WITH_FARMER_SELECT} WHERE ${conditions.join(' AND ')}`)
    .all(...params)
    .map(formatCropRow);

  const groups = new Map();

  for (const listing of listings) {
    const cropKey = listing.catalog_key || normaliseCropKey(listing.crop_name);
    const groupKey = `${cropKey}::${listing.unit}`;

    let group = groups.get(groupKey);
    if (!group) {
      group = {
        crop_key: cropKey,
        crop_name: listing.catalog_name_en || listing.crop_name,
        name_kn: listing.name_kn || null,
        category: listing.category,
        unit: listing.unit,
        prices: [],
        markets: new Set(),
        totalQuantity: 0,
        lastUpdated: null,
        listings: [],
      };
      groups.set(groupKey, group);
    }

    group.prices.push(Number(listing.price));
    group.markets.add(listing.market_location);
    group.totalQuantity += Number(listing.quantity) || 0;

    if (!group.lastUpdated || listing.updated_at > group.lastUpdated) {
      group.lastUpdated = listing.updated_at;
    }

    group.listings.push(listing);
  }

  const rates = [...groups.values()].map((group) => ({
    crop_key: group.crop_key,
    crop_name: group.crop_name,
    name_kn: group.name_kn,
    category: group.category,
    unit: group.unit,
    min: Number(Math.min(...group.prices).toFixed(2)),
    median: Number(computeMedian(group.prices).toFixed(2)),
    max: Number(Math.max(...group.prices).toFixed(2)),
    listingCount: group.listings.length,
    marketCount: group.markets.size,
    totalQuantity: Number(group.totalQuantity.toFixed(2)),
    lastUpdated: group.lastUpdated,
    listings: group.listings.sort(
      (a, b) =>
        String(a.market_location).localeCompare(String(b.market_location)) ||
        Number(a.price) - Number(b.price)
    ),
  }));

  rates.sort(
    (a, b) =>
      String(a.crop_name).localeCompare(String(b.crop_name)) ||
      String(a.unit).localeCompare(String(b.unit))
  );

  return res.json({ rates });
});

// Protected: list crops owned by authenticated farmer (always includes stale/hidden listings)
router.get('/my-crops', authenticateToken, (req, res) => {
  const crops = db
    .prepare(`${CROP_WITH_FARMER_SELECT} WHERE c.farmer_id = ? ORDER BY c.updated_at DESC, c.id DESC`)
    .all(req.farmer.id)
    .map(formatCropRow);

  return res.json({ crops, staleHideDays: getStaleHideDays() });
});

// Public: get farmer contact details for a single crop listing
router.get('/crops/:id/contact', contactLimiter, (req, res) => {
  const cropId = Number(req.params.id);
  if (!Number.isInteger(cropId) || cropId <= 0) {
    return res.status(400).json({ error: 'Invalid crop ID.', code: 'INVALID_ID' });
  }

  const contact = db
    .prepare(
      `SELECT
         f.full_name AS farmer_name,
         f.phone AS farmer_phone,
         f.stall_timings AS stall_timings,
         c.updated_at AS updated_at
       FROM crops c
       JOIN farmers f ON f.id = c.farmer_id
       WHERE c.id = ?`
    )
    .get(cropId);

  if (!contact) {
    return res.status(404).json({ error: 'Crop listing not found.', code: 'NOT_FOUND' });
  }

  if (isStaleListing(contact.updated_at)) {
    return res.status(404).json({ error: 'Crop listing not found.', code: 'NOT_FOUND' });
  }

  return res.json({
    farmer_name: contact.farmer_name,
    farmer_phone: contact.farmer_phone,
    stall_timings: contact.stall_timings,
  });
});

// Public: get single crop detail
router.get('/crops/:id', (req, res) => {
  const cropId = Number(req.params.id);
  if (!Number.isInteger(cropId) || cropId <= 0) {
    return res.status(400).json({ error: 'Invalid crop ID.', code: 'INVALID_ID' });
  }

  const crop = db.prepare(`${CROP_WITH_FARMER_SELECT} WHERE c.id = ?`).get(cropId);
  if (!crop) {
    return res.status(404).json({ error: 'Crop listing not found.', code: 'NOT_FOUND' });
  }

  if (req.query.includeStale !== 'true' && isStaleListing(crop.updated_at)) {
    return res.status(404).json({ error: 'Crop listing not found.', code: 'NOT_FOUND' });
  }

  return res.json({ crop: formatCropRow(crop) });
});

// Protected: create new crop listing
router.post('/crops', authenticateToken, (req, res) => {
  const resolvedCrop = resolveCropFields(req.body, null);
  if (resolvedCrop.error) {
    return res.status(400).json({ error: resolvedCrop.error, code: resolvedCrop.code });
  }
  const { catalog_key, crop_name, category, unit } = resolvedCrop;

  const resolvedMarket = resolveMarketLocation(req.body, {
    fallbackLocation: req.farmer.market_location,
  });
  if (resolvedMarket.error) {
    return res.status(400).json({ error: resolvedMarket.error, code: resolvedMarket.code });
  }
  const { market_location } = resolvedMarket;

  const price = Number(req.body.price);
  const quantity = Number(req.body.quantity);
  const requestedStatus = String(req.body.status || 'Available').trim();
  const harvest_date = String(req.body.harvest_date || todayIST()).trim();
  const description = String(req.body.description || '').trim();

  if (!crop_name || !category || !unit || !harvest_date || !market_location) {
    return res.status(400).json({
      error: 'Crop name, category, unit, harvest date, and market location are required.',
      code: 'VALIDATION_ERROR',
    });
  }

  if (crop_name.length > 60 || market_location.length > 80 || description.length > 300) {
    return res.status(400).json({
      error: 'Input exceeds maximum length (crop name 60, market location 80, description 300).',
      code: 'VALIDATION_ERROR',
    });
  }

  if (!VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'Invalid crop category.', code: 'VALIDATION_ERROR' });
  }

  if (!ALLOWED_UNITS.includes(unit)) {
    return res.status(400).json({ error: 'Invalid unit.', code: 'VALIDATION_ERROR' });
  }

  if (!VALID_STATUSES.includes(requestedStatus)) {
    return res.status(400).json({ error: 'Invalid availability status.', code: 'VALIDATION_ERROR' });
  }

  if (!isValidHarvestDate(harvest_date)) {
    return res.status(400).json({
      error: 'Harvest date must be a valid YYYY-MM-DD date within the last 365 days and not in the future.',
      code: 'VALIDATION_ERROR',
    });
  }

  if (!Number.isFinite(price) || price < 0.01 || price > 1000000) {
    return res.status(400).json({
      error: 'Price must be between 0.01 and 1,000,000.',
      code: 'VALIDATION_ERROR',
    });
  }

  if (!Number.isFinite(quantity) || quantity < 0 || quantity > 1000000) {
    return res.status(400).json({
      error: 'Quantity must be between 0 and 1,000,000.',
      code: 'VALIDATION_ERROR',
    });
  }

  const outlier = checkPriceOutlier({
    catalog_key,
    crop_name,
    unit,
    price,
    confirm_price: req.body.confirm_price,
  });
  if (outlier) {
    return res.status(422).json({
      error: outlier.message,
      message: outlier.message,
      code: 'PRICE_OUTLIER',
      median: outlier.median,
    });
  }

  const stock = normalizeStockState({ quantity, status: requestedStatus });
  const nowIso = new Date().toISOString();

  const createTx = db.transaction(() => {
    const result = db
      .prepare(
        `INSERT INTO crops (
          farmer_id, catalog_key, crop_name, category, price, unit, quantity,
          status, harvest_date, market_location, description, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        req.farmer.id,
        catalog_key,
        crop_name,
        category,
        price,
        unit,
        stock.quantity,
        stock.status,
        harvest_date,
        market_location,
        description,
        nowIso
      );

    upsertPriceReport({
      farmer_id: req.farmer.id,
      catalog_key,
      crop_name,
      market_location,
      unit,
      price,
    });

    return result.lastInsertRowid;
  });

  const newId = createTx();
  const created = db.prepare(`${CROP_WITH_FARMER_SELECT} WHERE c.id = ?`).get(newId);
  return res.status(201).json({ crop: formatCropRow(created) });
});

// Protected: update crop listing (full edit)
router.put('/crops/:id', authenticateToken, (req, res) => {
  const cropId = Number(req.params.id);
  if (!Number.isInteger(cropId) || cropId <= 0) {
    return res.status(400).json({ error: 'Invalid crop ID.', code: 'INVALID_ID' });
  }

  const existing = db.prepare('SELECT * FROM crops WHERE id = ?').get(cropId);
  if (!existing) {
    return res.status(404).json({ error: 'Crop listing not found.', code: 'NOT_FOUND' });
  }

  if (existing.farmer_id !== req.farmer.id) {
    return res.status(403).json({ error: 'You do not have permission to edit this listing.', code: 'FORBIDDEN' });
  }

  const resolvedCrop = resolveCropFields(req.body, existing);
  if (resolvedCrop.error) {
    return res.status(400).json({ error: resolvedCrop.error, code: resolvedCrop.code });
  }
  const { catalog_key, crop_name, category, unit } = resolvedCrop;

  const resolvedMarket = resolveMarketLocation(req.body, { existing });
  if (resolvedMarket.error) {
    return res.status(400).json({ error: resolvedMarket.error, code: resolvedMarket.code });
  }
  const { market_location } = resolvedMarket;

  const price = req.body.price !== undefined ? Number(req.body.price) : existing.price;
  const quantity = req.body.quantity !== undefined ? Number(req.body.quantity) : existing.quantity;
  const requestedStatus =
    req.body.status !== undefined
      ? String(req.body.status).trim()
      : existing.status === 'Sold Out' && quantity > 0
        ? 'Available'
        : existing.status;
  const harvest_date = req.body.harvest_date !== undefined ? String(req.body.harvest_date).trim() : existing.harvest_date;
  const description = req.body.description !== undefined ? String(req.body.description).trim() : existing.description;

  if (!crop_name || !unit || !harvest_date || !market_location) {
    return res.status(400).json({ error: 'Required crop fields cannot be empty.', code: 'VALIDATION_ERROR' });
  }

  if (crop_name.length > 60 || market_location.length > 80 || description.length > 300) {
    return res.status(400).json({
      error: 'Input exceeds maximum length (crop name 60, market location 80, description 300).',
      code: 'VALIDATION_ERROR',
    });
  }

  if (!VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'Invalid crop category.', code: 'VALIDATION_ERROR' });
  }

  if (!ALLOWED_UNITS.includes(unit)) {
    return res.status(400).json({ error: 'Invalid unit.', code: 'VALIDATION_ERROR' });
  }

  if (!VALID_STATUSES.includes(requestedStatus)) {
    return res.status(400).json({ error: 'Invalid availability status.', code: 'VALIDATION_ERROR' });
  }

  if (req.body.harvest_date !== undefined && !isValidHarvestDate(harvest_date)) {
    return res.status(400).json({
      error: 'Harvest date must be a valid YYYY-MM-DD date within the last 365 days and not in the future.',
      code: 'VALIDATION_ERROR',
    });
  }

  if (!Number.isFinite(price) || price < 0.01 || price > 1000000) {
    return res.status(400).json({
      error: 'Price must be between 0.01 and 1,000,000.',
      code: 'VALIDATION_ERROR',
    });
  }

  if (!Number.isFinite(quantity) || quantity < 0 || quantity > 1000000) {
    return res.status(400).json({
      error: 'Quantity must be between 0 and 1,000,000.',
      code: 'VALIDATION_ERROR',
    });
  }

  const priceOrIdentityChanged =
    price !== existing.price ||
    unit !== existing.unit ||
    catalog_key !== existing.catalog_key ||
    crop_name !== existing.crop_name ||
    market_location !== existing.market_location;

  const existingKey = existing.catalog_key || normaliseCropKey(existing.crop_name);
  const nextKey = catalog_key || normaliseCropKey(crop_name);

  if (price !== existing.price || unit !== existing.unit || nextKey !== existingKey) {
    const outlier = checkPriceOutlier({
      catalog_key,
      crop_name,
      unit,
      price,
      confirm_price: req.body.confirm_price,
    });
    if (outlier) {
      return res.status(422).json({
        error: outlier.message,
        message: outlier.message,
        code: 'PRICE_OUTLIER',
        median: outlier.median,
      });
    }
  }

  const stock = normalizeStockState({ quantity, status: requestedStatus });
  const nowIso = new Date().toISOString();

  const updateTx = db.transaction(() => {
    db.prepare(
      `UPDATE crops
       SET catalog_key = ?, crop_name = ?, category = ?, price = ?, unit = ?, quantity = ?,
           status = ?, harvest_date = ?, market_location = ?, description = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      catalog_key,
      crop_name,
      category,
      price,
      unit,
      stock.quantity,
      stock.status,
      harvest_date,
      market_location,
      description,
      nowIso,
      cropId
    );

    if (priceOrIdentityChanged) {
      upsertPriceReport({
        farmer_id: req.farmer.id,
        catalog_key,
        crop_name,
        market_location,
        unit,
        price,
      });
    }
  });

  updateTx();

  const updated = db.prepare(`${CROP_WITH_FARMER_SELECT} WHERE c.id = ?`).get(cropId);
  return res.json({ crop: formatCropRow(updated) });
});

// Protected: quick update for price, quantity, and sold_out state
router.patch('/crops/:id/quick', authenticateToken, (req, res) => {
  const cropId = Number(req.params.id);
  if (!Number.isInteger(cropId) || cropId <= 0) {
    return res.status(400).json({ error: 'Invalid crop ID.', code: 'INVALID_ID' });
  }

  const existing = db.prepare('SELECT * FROM crops WHERE id = ?').get(cropId);
  if (!existing) {
    return res.status(404).json({ error: 'Crop listing not found.', code: 'NOT_FOUND' });
  }

  if (existing.farmer_id !== req.farmer.id) {
    return res.status(403).json({ error: 'You do not have permission to edit this listing.', code: 'FORBIDDEN' });
  }

  const hasPrice = req.body.price !== undefined;
  const hasQuantity = req.body.quantity !== undefined;
  const hasSoldOut = req.body.sold_out !== undefined;

  if (!hasPrice && !hasQuantity && !hasSoldOut) {
    return res.status(400).json({
      error: 'Provide at least one of price, quantity, or sold_out.',
      code: 'VALIDATION_ERROR',
    });
  }

  if (hasSoldOut && typeof req.body.sold_out !== 'boolean') {
    return res.status(400).json({ error: 'sold_out must be a boolean.', code: 'VALIDATION_ERROR' });
  }

  const nextPrice = hasPrice ? Number(req.body.price) : existing.price;
  if (hasPrice && (!Number.isFinite(nextPrice) || nextPrice < 0.01 || nextPrice > 1000000)) {
    return res.status(400).json({
      error: 'Price must be between 0.01 and 1,000,000.',
      code: 'VALIDATION_ERROR',
    });
  }

  let candidateQty = existing.quantity;
  if (hasQuantity) {
    candidateQty = Number(req.body.quantity);
    if (!Number.isFinite(candidateQty) || candidateQty < 0 || candidateQty > 1000000) {
      return res.status(400).json({
        error: 'Quantity must be between 0 and 1,000,000.',
        code: 'VALIDATION_ERROR',
      });
    }
  }

  let stock;
  if (req.body.sold_out === true) {
    stock = normalizeStockState({ quantity: 0, status: 'Sold Out' });
  } else if (req.body.sold_out === false) {
    const restockQty = hasQuantity ? candidateQty : existing.quantity > 0 ? existing.quantity : 1;
    const restockStatus = existing.status === 'Sold Out' ? 'Available' : existing.status;
    stock = normalizeStockState({ quantity: restockQty, status: restockStatus });
  } else {
    const targetStatus = existing.status === 'Sold Out' && candidateQty > 0 ? 'Available' : existing.status;
    stock = normalizeStockState({ quantity: candidateQty, status: targetStatus });
  }

  if (hasPrice && nextPrice !== existing.price) {
    const outlier = checkPriceOutlier({
      catalog_key: existing.catalog_key,
      crop_name: existing.crop_name,
      unit: existing.unit,
      price: nextPrice,
      confirm_price: req.body.confirm_price,
    });
    if (outlier) {
      return res.status(422).json({
        error: outlier.message,
        message: outlier.message,
        code: 'PRICE_OUTLIER',
        median: outlier.median,
      });
    }
  }

  const nowIso = new Date().toISOString();
  const quickTx = db.transaction(() => {
    db.prepare(
      `UPDATE crops
       SET price = ?, quantity = ?, status = ?, updated_at = ?
       WHERE id = ?`
    ).run(nextPrice, stock.quantity, stock.status, nowIso, cropId);

    if (hasPrice) {
      upsertPriceReport({
        farmer_id: req.farmer.id,
        catalog_key: existing.catalog_key,
        crop_name: existing.crop_name,
        market_location: existing.market_location,
        unit: existing.unit,
        price: nextPrice,
      });
    }
  });

  quickTx();

  const updated = db.prepare(`${CROP_WITH_FARMER_SELECT} WHERE c.id = ?`).get(cropId);
  return res.json({ crop: formatCropRow(updated) });
});

// Protected: confirm listing is still available at current price (refreshes updated_at)
router.post('/crops/:id/confirm', authenticateToken, (req, res) => {
  const cropId = Number(req.params.id);
  if (!Number.isInteger(cropId) || cropId <= 0) {
    return res.status(400).json({ error: 'Invalid crop ID.', code: 'INVALID_ID' });
  }

  const existing = db.prepare('SELECT id, farmer_id FROM crops WHERE id = ?').get(cropId);
  if (!existing) {
    return res.status(404).json({ error: 'Crop listing not found.', code: 'NOT_FOUND' });
  }

  if (existing.farmer_id !== req.farmer.id) {
    return res.status(403).json({
      error: 'You do not have permission to confirm this listing.',
      code: 'FORBIDDEN',
    });
  }

  const nowIso = new Date().toISOString();
  db.prepare('UPDATE crops SET updated_at = ? WHERE id = ?').run(nowIso, cropId);

  const updated = db.prepare(`${CROP_WITH_FARMER_SELECT} WHERE c.id = ?`).get(cropId);
  return res.json({ crop: formatCropRow(updated) });
});

// Protected: delete crop listing
router.delete('/crops/:id', authenticateToken, (req, res) => {
  const cropId = Number(req.params.id);
  if (!Number.isInteger(cropId) || cropId <= 0) {
    return res.status(400).json({ error: 'Invalid crop ID.', code: 'INVALID_ID' });
  }

  const existing = db.prepare('SELECT id, farmer_id FROM crops WHERE id = ?').get(cropId);
  if (!existing) {
    return res.status(404).json({ error: 'Crop listing not found.', code: 'NOT_FOUND' });
  }

  if (existing.farmer_id !== req.farmer.id) {
    return res.status(403).json({ error: 'You do not have permission to delete this listing.', code: 'FORBIDDEN' });
  }

  db.prepare('DELETE FROM crops WHERE id = ?').run(cropId);
  return res.json({ message: 'Crop listing deleted.' });
});

module.exports = router;
module.exports.normalizeStockState = normalizeStockState;
