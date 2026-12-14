const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');
const Database = require('better-sqlite3');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'krishiconnect-ref-test-'));
const tempDbPath = path.join(tmpDir, 'test-reference.db');

process.env.NODE_ENV = 'test';
process.env.DB_PATH = tempDbPath;
process.env.JWT_SECRET = 'test-jwt-secret-that-is-well-over-32-characters-long';
process.env.SEED_DEMO_DATA = 'false';

const app = require('../src/index');
const { db } = require('../src/db/database');
const { todayIST } = require('../src/utils/dates');

let server;
let baseUrl;
let token;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: 'Catalog Test Farmer',
      phone: '9876500001',
      market_location: 'Hassan Farmers Mandi',
      stall_timings: '6:00 AM - 1:00 PM',
      password: 'Password123',
    }),
  });
  assert.equal(regRes.status, 201);
  const regBody = await regRes.json();
  token = regBody.token;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  db.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('GET /api/reference returns seeded crops (>=40) and markets (>=15) even when SEED_DEMO_DATA=false', async () => {
  const res = await fetch(`${baseUrl}/api/reference`);
  assert.equal(res.status, 200);
  const body = await res.json();

  assert.ok(Array.isArray(body.crops));
  assert.ok(Array.isArray(body.markets));
  assert.ok(body.crops.length >= 40, `Expected >=40 crops, got ${body.crops.length}`);
  assert.ok(body.markets.length >= 15, `Expected >=15 markets, got ${body.markets.length}`);

  const cropKeys = new Set(body.crops.map((c) => c.key));
  const requiredKeys = [
    'coffee',
    'tomato',
    'onion',
    'potato',
    'rice',
    'toor_dal',
    'black_pepper',
    'cardamom',
    'banana',
    'mango',
    'spinach',
    'coriander_leaves',
    'brinjal',
    'cabbage',
    'carrot',
    'beans',
    'ragi',
    'jowar',
    'maize',
    'arecanut',
    'coconut',
    'ginger',
    'turmeric',
    'chilli',
    'grapes',
    'papaya',
    'methi',
    'sugarcane',
    'groundnut',
  ];
  for (const key of requiredKeys) {
    assert.ok(cropKeys.has(key), `Missing catalog crop key: ${key}`);
  }

  const marketNames = new Set(body.markets.map((m) => m.name_en));
  for (const name of [
    'Chikmagalur Main Market',
    'Hassan Farmers Mandi',
    'Mysuru Devaraja Market',
    'Kodagu Madikeri Market',
    'Mandya Rythu Bazaar',
  ]) {
    assert.ok(marketNames.has(name), `Missing existing market: ${name}`);
  }
});

test('selecting a catalog crop sets crop_name, category, default unit, and price_reports.crop_key', async () => {
  const tomatoRes = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      catalog_key: 'tomato',
      crop_name: 'Tomatoes',
      category: 'Fruits',
      price: 42,
      quantity: 80,
      market_location: 'Hassan Farmers Mandi',
    }),
  });
  assert.equal(tomatoRes.status, 201);
  const { crop: tomatoCrop } = await tomatoRes.json();
  assert.equal(tomatoCrop.catalog_key, 'tomato');
  assert.equal(tomatoCrop.crop_name, 'Tomato');
  assert.equal(tomatoCrop.name_kn, 'ಟೊಮೇಟೊ');
  assert.equal(tomatoCrop.category, 'Vegetables');
  assert.equal(tomatoCrop.unit, 'kg');

  const today = todayIST();
  const reportRow = db
    .prepare(
      `SELECT crop_key, crop_name FROM price_reports
       WHERE crop_key = 'tomato' AND market_location = 'Hassan Farmers Mandi' AND reported_date = ?`
    )
    .get(today);
  assert.ok(reportRow, 'Expected price_reports row with crop_key = tomato');
  assert.equal(reportRow.crop_name, 'Tomato');

  const bananaRes = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      catalog_key: 'banana',
      price: 60,
      quantity: 25,
      market_location: 'Mysuru Devaraja Market',
    }),
  });
  assert.equal(bananaRes.status, 201);
  const { crop: bananaCrop } = await bananaRes.json();
  assert.equal(bananaCrop.catalog_key, 'banana');
  assert.equal(bananaCrop.crop_name, 'Banana');
  assert.equal(bananaCrop.category, 'Fruits');
  assert.equal(bananaCrop.unit, 'dozen');

  const badCatalogRes = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      catalog_key: 'nonexistent_crop_key',
      price: 50,
      quantity: 10,
      market_location: 'Hassan Farmers Mandi',
    }),
  });
  assert.equal(badCatalogRes.status, 400);
  const badCatalogBody = await badCatalogRes.json();
  assert.equal(badCatalogBody.code, 'VALIDATION_ERROR');
});

test('searching "tomatoes" and "ಟೊಮೇಟೊ" both find catalog tomato listings', async () => {
  const enAliasRes = await fetch(`${baseUrl}/api/crops?search=${encodeURIComponent('tomatoes')}`);
  assert.equal(enAliasRes.status, 200);
  const enAliasBody = await enAliasRes.json();
  assert.ok(
    enAliasBody.crops.some((c) => c.catalog_key === 'tomato' && c.crop_name === 'Tomato'),
    'Expected search=tomatoes to find Tomato catalog listing'
  );

  const knRes = await fetch(`${baseUrl}/api/crops?search=${encodeURIComponent('ಟೊಮೇಟೊ')}`);
  assert.equal(knRes.status, 200);
  const knBody = await knRes.json();
  assert.ok(
    knBody.crops.some((c) => c.catalog_key === 'tomato' && c.crop_name === 'Tomato'),
    'Expected search=ಟೊಮೇಟೊ to find Tomato catalog listing'
  );
});

test('invalid market is rejected unless marked Other, and free-text Other crop works', async () => {
  const rejectedRes = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      catalog_key: 'onion',
      price: 45,
      quantity: 30,
      market_location: 'Nonexistent Fake Mandi',
    }),
  });
  assert.equal(rejectedRes.status, 400);
  const rejectedBody = await rejectedRes.json();
  assert.equal(rejectedBody.code, 'VALIDATION_ERROR');

  const otherMarketRes = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      crop_name: 'Jackfruit',
      category: 'Fruits',
      price: 90,
      unit: 'kg',
      quantity: 12,
      market_location: 'Kanakapura Weekly Shandy',
      market_is_other: true,
    }),
  });
  assert.equal(otherMarketRes.status, 201);
  const { crop: otherCrop } = await otherMarketRes.json();
  assert.equal(otherCrop.catalog_key, null);
  assert.equal(otherCrop.crop_name, 'Jackfruit');
  assert.equal(otherCrop.market_location, 'Kanakapura Weekly Shandy');

  const putRejectRes = await fetch(`${baseUrl}/api/crops/${otherCrop.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      market_location: 'Bogus Unlisted Market',
    }),
  });
  assert.equal(putRejectRes.status, 400);
});

test('migration v3 backfill maps "Tomatoes" to tomato and leaves unmatched rows as free text', () => {
  const v2DbPath = path.join(tmpDir, 'v2-backfill.db');
  const v2Db = new Database(v2DbPath);

  v2Db.exec(`
    CREATE TABLE farmers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      market_location TEXT NOT NULL,
      stall_timings TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE crops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NOT NULL,
      crop_name TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'kg',
      quantity REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'Available',
      harvest_date TEXT NOT NULL,
      market_location TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE price_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NULL,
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
    CREATE TABLE price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      crop_name TEXT NOT NULL,
      category TEXT NOT NULL,
      market_location TEXT NOT NULL,
      recorded_date TEXT NOT NULL,
      price REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'kg'
    );
  `);

  v2Db
    .prepare(
      `INSERT INTO farmers (full_name, phone, password_hash, market_location, stall_timings)
       VALUES ('Backfill Farmer', '9845099999', 'hash', 'Hassan Farmers Mandi', '6 AM - 1 PM')`
    )
    .run();

  v2Db
    .prepare(
      `INSERT INTO crops (farmer_id, crop_name, category, price, unit, quantity, status, harvest_date, market_location)
       VALUES (1, 'Tomatoes', 'Vegetables', 40, 'kg', 50, 'Available', '2026-12-06', 'Hassan Farmers Mandi')`
    )
    .run();
  v2Db
    .prepare(
      `INSERT INTO crops (farmer_id, crop_name, category, price, unit, quantity, status, harvest_date, market_location)
       VALUES (1, 'Exotic Dragon Fruit', 'Fruits', 220, 'kg', 10, 'Available', '2026-12-06', 'Hassan Farmers Mandi')`
    )
    .run();

  v2Db
    .prepare(
      `INSERT INTO price_reports (farmer_id, crop_key, crop_name, market_location, unit, price, reported_date, source)
       VALUES (1, 'tomatoes', 'Tomatoes', 'Hassan Farmers Mandi', 'kg', 40, '2026-12-06', 'farmer')`
    )
    .run();
  v2Db
    .prepare(
      `INSERT INTO price_reports (farmer_id, crop_key, crop_name, market_location, unit, price, reported_date, source)
       VALUES (1, 'exotic dragon fruit', 'Exotic Dragon Fruit', 'Hassan Farmers Mandi', 'kg', 220, '2026-12-06', 'farmer')`
    )
    .run();

  v2Db.pragma('user_version = 2');
  v2Db.close();

  const serverRoot = path.join(__dirname, '..');
  const migrateResult = spawnSync(
    process.execPath,
    ['-e', "require('./src/db/database');"],
    {
      cwd: serverRoot,
      env: {
        ...process.env,
        NODE_ENV: 'test',
        DB_PATH: v2DbPath,
      },
      encoding: 'utf8',
    }
  );
  assert.equal(migrateResult.status, 0, migrateResult.stderr);

  const migrated = new Database(v2DbPath);
  try {
    assert.equal(migrated.pragma('user_version', { simple: true }), 4);

    const farmerRow = migrated.prepare("SELECT token_version FROM farmers WHERE phone = '9845099999'").get();
    assert.equal(farmerRow.token_version, 1);

    const tomatoRow = migrated.prepare("SELECT catalog_key FROM crops WHERE crop_name = 'Tomatoes'").get();
    assert.equal(tomatoRow.catalog_key, 'tomato');

    const exoticRow = migrated.prepare("SELECT catalog_key FROM crops WHERE crop_name = 'Exotic Dragon Fruit'").get();
    assert.equal(exoticRow.catalog_key, null);

    const tomatoReport = migrated.prepare("SELECT crop_key FROM price_reports WHERE crop_name = 'Tomatoes'").get();
    assert.equal(tomatoReport.crop_key, 'tomato');

    const exoticReport = migrated
      .prepare("SELECT crop_key FROM price_reports WHERE crop_name = 'Exotic Dragon Fruit'")
      .get();
    assert.equal(exoticReport.crop_key, 'exotic dragon fruit');
  } finally {
    migrated.close();
  }
});

test('client cropLabel and marketLabel helpers respect lang="kn" and free-text fallbacks', async () => {
  const { cropLabel, marketLabel } = await import(
    pathToFileURL(path.join(__dirname, '..', '..', 'client', 'src', 'utils', 'constants.js')).href
  );

  const tomato = { crop_name: 'Tomato', name_kn: 'ಟೊಮೇಟೊ' };
  const freeTextCrop = { crop_name: 'Jackfruit', name_kn: null };

  assert.equal(cropLabel(tomato, 'en'), 'Tomato');
  assert.equal(cropLabel(tomato, 'kn'), 'ಟೊಮೇಟೊ');
  assert.equal(cropLabel(freeTextCrop, 'kn'), 'Jackfruit');

  const markets = [{ name_en: 'Hassan Farmers Mandi', name_kn: 'ಹಾಸನ ರೈತ ಮಂಡಿ' }];
  assert.equal(marketLabel('Hassan Farmers Mandi', 'en', markets), 'Hassan Farmers Mandi');
  assert.equal(marketLabel('Hassan Farmers Mandi', 'kn', markets), 'ಹಾಸನ ರೈತ ಮಂಡಿ');
  assert.equal(marketLabel('Other Shandy', 'kn', markets), 'Other Shandy');
});
