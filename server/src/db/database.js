const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const { todayIST } = require('../utils/dates');
const { seedReferenceData, buildCatalogAliasLookup } = require('./referenceData');

const ALLOWED_UNITS = ['kg', 'quintal', 'dozen', 'bunch', 'litre'];

function normaliseCropKey(name) {
  return String(name || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

const rawDbPath = process.env.DB_PATH ? process.env.DB_PATH.trim() : '';
const DB_PATH =
  rawDbPath === ':memory:'
    ? ':memory:'
    : rawDbPath
      ? path.resolve(rawDbPath)
      : path.join(__dirname, '..', '..', 'data', 'market.db');

if (DB_PATH !== ':memory:') {
  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('busy_timeout = 5000');
db.pragma('foreign_keys = ON');

function migrateToV2() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS price_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NULL REFERENCES farmers(id) ON DELETE SET NULL,
      crop_key TEXT NOT NULL,
      crop_name TEXT NOT NULL,
      market_location TEXT NOT NULL,
      unit TEXT NOT NULL,
      price REAL NOT NULL,
      reported_date TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'farmer',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(farmer_id, crop_key, market_location, unit, reported_date)
    );

    CREATE INDEX IF NOT EXISTS idx_price_reports_crop_date
      ON price_reports(crop_key, reported_date);
  `);

  const today = todayIST();
  const existingCrops = db
    .prepare('SELECT farmer_id, crop_name, market_location, unit, price FROM crops')
    .all();

  const insertBackfill = db.prepare(`
    INSERT OR IGNORE INTO price_reports (
      farmer_id, crop_key, crop_name, market_location, unit, price, reported_date, source
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'farmer')
  `);

  for (const crop of existingCrops) {
    insertBackfill.run(
      crop.farmer_id,
      normaliseCropKey(crop.crop_name),
      crop.crop_name,
      crop.market_location,
      crop.unit,
      crop.price,
      today
    );
  }
}

function migrateToV3() {
  const cropColumns = db.prepare('PRAGMA table_info(crops)').all();
  const hasCatalogKey = cropColumns.some((col) => col.name === 'catalog_key');
  if (!hasCatalogKey) {
    db.exec('ALTER TABLE crops ADD COLUMN catalog_key TEXT NULL REFERENCES crop_catalog(key)');
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_crops_catalog_key ON crops(catalog_key)');

  const aliasLookup = buildCatalogAliasLookup(db);

  const cropsToBackfill = db
    .prepare('SELECT id, crop_name FROM crops WHERE catalog_key IS NULL')
    .all();
  const updateCropCatalogKey = db.prepare('UPDATE crops SET catalog_key = ? WHERE id = ?');

  for (const row of cropsToBackfill) {
    const match = aliasLookup.get(normaliseCropKey(row.crop_name));
    if (match) {
      updateCropCatalogKey.run(match.key, row.id);
    }
  }

  const reports = db
    .prepare(
      'SELECT id, farmer_id, crop_key, crop_name, market_location, unit, reported_date FROM price_reports'
    )
    .all();

  const findExistingCanonicalReport = db.prepare(
    `SELECT id FROM price_reports
     WHERE farmer_id IS ? AND crop_key = ? AND market_location = ? AND unit = ? AND reported_date = ?`
  );
  const updateReportKey = db.prepare('UPDATE price_reports SET crop_key = ? WHERE id = ?');
  const deleteDuplicateReport = db.prepare('DELETE FROM price_reports WHERE id = ?');

  for (const row of reports) {
    const match =
      aliasLookup.get(normaliseCropKey(row.crop_key)) ||
      aliasLookup.get(normaliseCropKey(row.crop_name));

    if (match && match.key !== row.crop_key) {
      const conflict = findExistingCanonicalReport.get(
        row.farmer_id,
        match.key,
        row.market_location,
        row.unit,
        row.reported_date
      );
      if (conflict) {
        deleteDuplicateReport.run(row.id);
      } else {
        updateReportKey.run(match.key, row.id);
      }
    }
  }
}

function migrateToV4() {
  const farmerColumns = db.prepare('PRAGMA table_info(farmers)').all();
  const hasTokenVersion = farmerColumns.some((col) => col.name === 'token_version');
  if (!hasTokenVersion) {
    db.exec('ALTER TABLE farmers ADD COLUMN token_version INTEGER NOT NULL DEFAULT 1');
  }
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS farmers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      market_location TEXT NOT NULL,
      stall_timings TEXT NOT NULL,
      token_version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS crop_catalog (
      key TEXT PRIMARY KEY,
      name_en TEXT NOT NULL,
      name_kn TEXT NOT NULL,
      category TEXT NOT NULL,
      default_unit TEXT NOT NULL,
      aliases TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS markets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name_en TEXT UNIQUE NOT NULL,
      name_kn TEXT NOT NULL,
      district TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS crops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NOT NULL,
      crop_name TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'kg',
      quantity REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'Limited Stock', 'Sold Out')),
      harvest_date TEXT NOT NULL,
      market_location TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      crop_name TEXT NOT NULL,
      category TEXT NOT NULL,
      market_location TEXT NOT NULL,
      recorded_date TEXT NOT NULL,
      price REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'kg'
    );

    CREATE INDEX IF NOT EXISTS idx_crops_farmer_id ON crops(farmer_id);
    CREATE INDEX IF NOT EXISTS idx_crops_category ON crops(category);
    CREATE INDEX IF NOT EXISTS idx_crops_location ON crops(market_location);
    CREATE INDEX IF NOT EXISTS idx_price_history_lookup ON price_history(crop_name, market_location, recorded_date);
  `);

  const currentVersion = db.pragma('user_version', { simple: true });
  if (currentVersion < 2) {
    const runV2 = db.transaction(() => {
      migrateToV2();
      db.pragma('user_version = 2');
    });
    runV2();
  }

  // Always seed reference data idempotently at startup (not gated by SEED_DEMO_DATA)
  seedReferenceData(db);

  const postV2Version = db.pragma('user_version', { simple: true });
  if (postV2Version < 3) {
    const runV3 = db.transaction(() => {
      migrateToV3();
      db.pragma('user_version = 3');
    });
    runV3();
  }

  const postV3Version = db.pragma('user_version', { simple: true });
  if (postV3Version < 4) {
    const runV4 = db.transaction(() => {
      migrateToV4();
      db.pragma('user_version = 4');
    });
    runV4();
  }
}

initSchema();

function closeDatabase() {
  if (!db.open) return;
  if (DB_PATH !== ':memory:') {
    db.pragma('wal_checkpoint(TRUNCATE)');
  }
  db.close();
}

module.exports = {
  db,
  DB_PATH,
  initSchema,
  closeDatabase,
  ALLOWED_UNITS,
  normaliseCropKey,
};
