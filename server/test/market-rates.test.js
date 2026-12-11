const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'krishiconnect-market-rates-test-'));
const tempDbPath = path.join(tmpDir, 'test-market-rates.db');

process.env.NODE_ENV = 'test';
process.env.DB_PATH = tempDbPath;
process.env.JWT_SECRET = 'test-jwt-secret-that-is-well-over-32-characters-long';
process.env.SEED_DEMO_DATA = 'false';

const app = require('../src/index');
const { db } = require('../src/db/database');

let server;
let baseUrl;
let hassanToken;
let mandyaToken;
let soldOutId;
let staleOnionId;

async function registerFarmer({ full_name, phone, market_location }) {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name,
      phone,
      market_location,
      stall_timings: '6:00 AM - 1:00 PM',
      password: 'Password123',
    }),
  });
  const text = await res.text();
  assert.equal(res.status, 201, text);
  return JSON.parse(text).token;
}

async function createListing(token, payload) {
  const res = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  assert.equal(res.status, 201, text);
  return JSON.parse(text).crop;
}

async function getRates(query = '') {
  const res = await fetch(`${baseUrl}/api/market-rates${query}`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(Array.isArray(body.rates), 'market-rates must return a rates array');
  return body.rates;
}

function findRate(rates, cropKey, unit) {
  return rates.find((rate) => rate.crop_key === cropKey && rate.unit === unit);
}

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  hassanToken = await registerFarmer({
    full_name: 'Hassan Farmer',
    phone: '9845200001',
    market_location: 'Hassan Farmers Mandi',
  });
  mandyaToken = await registerFarmer({
    full_name: 'Mandya Farmer',
    phone: '9845200002',
    market_location: 'Mandya Rythu Bazaar',
  });

  // Tomato sold per kg by two farmers, in two markets.
  await createListing(hassanToken, {
    catalog_key: 'tomato',
    price: 40,
    quantity: 50,
    unit: 'kg',
    market_location: 'Hassan Farmers Mandi',
  });
  await createListing(mandyaToken, {
    catalog_key: 'tomato',
    price: 50,
    quantity: 30,
    unit: 'kg',
    market_location: 'Mandya Rythu Bazaar',
  });

  // Same crop sold by the quintal: must never be pooled with the kg prices.
  await createListing(hassanToken, {
    catalog_key: 'tomato',
    price: 4000,
    quantity: 5,
    unit: 'quintal',
    market_location: 'Hassan Farmers Mandi',
  });

  // Fruits, to prove the category filter works.
  await createListing(mandyaToken, {
    catalog_key: 'banana',
    price: 60,
    quantity: 12,
    market_location: 'Mandya Rythu Bazaar',
  });

  // Sold-out listing: must be excluded from the summary.
  const soldOut = await createListing(mandyaToken, {
    catalog_key: 'potato',
    price: 32,
    quantity: 10,
    market_location: 'Mandya Rythu Bazaar',
  });
  soldOutId = soldOut.id;
  const soldOutRes = await fetch(`${baseUrl}/api/crops/${soldOutId}/quick`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${mandyaToken}` },
    body: JSON.stringify({ sold_out: true }),
  });
  assert.equal(soldOutRes.status, 200);

  // Stale listing: hidden unless includeStale=true.
  const staleOnion = await createListing(mandyaToken, {
    catalog_key: 'onion',
    price: 44,
    quantity: 20,
    market_location: 'Mandya Rythu Bazaar',
  });
  staleOnionId = staleOnion.id;
  db.prepare('UPDATE crops SET updated_at = ? WHERE id = ?').run(
    new Date(Date.now() - 20 * 86400000).toISOString(),
    staleOnionId
  );
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  db.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('GET /api/market-rates returns one summary per crop_key and unit with all required fields', async () => {
  const rates = await getRates();
  const tomatoKg = findRate(rates, 'tomato', 'kg');

  assert.ok(tomatoKg, 'Expected a tomato/kg summary');
  assert.deepEqual(Object.keys(tomatoKg).sort(), [
    'category',
    'crop_key',
    'crop_name',
    'lastUpdated',
    'listingCount',
    'listings',
    'marketCount',
    'max',
    'median',
    'min',
    'name_kn',
    'totalQuantity',
    'unit',
  ]);

  assert.equal(tomatoKg.crop_name, 'Tomato');
  assert.equal(tomatoKg.name_kn, 'ಟೊಮೇಟೊ');
  assert.equal(tomatoKg.category, 'Vegetables');
  assert.equal(tomatoKg.unit, 'kg');
  assert.equal(tomatoKg.min, 40);
  assert.equal(tomatoKg.median, 45);
  assert.equal(tomatoKg.max, 50);
  assert.equal(tomatoKg.listingCount, 2);
  assert.equal(tomatoKg.marketCount, 2);
  assert.equal(tomatoKg.totalQuantity, 80);
  assert.match(tomatoKg.lastUpdated, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/);
});

test('GET /api/market-rates never mixes units (kg vs quintal stay separate)', async () => {
  const rates = await getRates();
  const tomatoKg = findRate(rates, 'tomato', 'kg');
  const tomatoQuintal = findRate(rates, 'tomato', 'quintal');

  assert.ok(tomatoQuintal, 'Expected a separate tomato/quintal summary');
  assert.equal(tomatoQuintal.min, 4000);
  assert.equal(tomatoQuintal.median, 4000);
  assert.equal(tomatoQuintal.max, 4000);
  assert.equal(tomatoQuintal.listingCount, 1);
  assert.equal(tomatoQuintal.totalQuantity, 5);

  // The kg summary must ignore the 4000/quintal listing entirely.
  assert.equal(tomatoKg.max, 50);
  assert.equal(tomatoKg.listingCount, 2);
  assert.ok(tomatoKg.listings.every((listing) => listing.unit === 'kg'));

  const banana = findRate(rates, 'banana', 'dozen');
  assert.ok(banana, 'Catalog default units (dozen) must be respected');
  assert.equal(banana.listingCount, 1);
});

test('GET /api/market-rates excludes sold-out and stale listings unless includeStale=true', async () => {
  const rates = await getRates();
  assert.equal(findRate(rates, 'potato', 'kg'), undefined, 'Sold-out listings must be excluded');
  assert.equal(findRate(rates, 'onion', 'kg'), undefined, 'Stale listings must be excluded');

  const withStale = await getRates('?includeStale=true');
  assert.ok(findRate(withStale, 'onion', 'kg'), 'includeStale=true must include stale listings');
  assert.equal(
    findRate(withStale, 'potato', 'kg'),
    undefined,
    'includeStale must never include sold-out listings'
  );
});

test('GET /api/market-rates honours the category and market filters', async () => {
  const fruits = await getRates('?category=Fruits');
  assert.deepEqual(
    fruits.map((rate) => `${rate.crop_key}:${rate.unit}`),
    ['banana:dozen'],
    'category=Fruits must only return fruit listings'
  );

  const hassan = await getRates(`?market=${encodeURIComponent('Hassan Farmers Mandi')}`);
  const tomatoKg = findRate(hassan, 'tomato', 'kg');
  assert.ok(tomatoKg);
  assert.equal(tomatoKg.listingCount, 1);
  assert.equal(tomatoKg.min, 40);
  assert.equal(tomatoKg.max, 40);
  assert.equal(tomatoKg.marketCount, 1);

  // A category with no live listings yields an empty array, not an error.
  assert.deepEqual(await getRates('?category=Leafy%20Greens'), []);
});

test('GET /api/market-rates listings power the contact modal without leaking phone numbers', async () => {
  const rates = await getRates();
  const tomatoKg = findRate(rates, 'tomato', 'kg');

  assert.equal(tomatoKg.listings.length, 2);
  for (const listing of tomatoKg.listings) {
    assert.equal(Object.hasOwn(listing, 'farmer_phone'), false, 'Listings must not expose farmer_phone');
    assert.ok(listing.id);
    assert.ok(listing.farmer_name);
    assert.ok(listing.market_location);
    assert.ok(listing.status);
    assert.match(listing.updated_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/);
  }

  // Listings are grouped by market for the expandable view.
  const markets = tomatoKg.listings.map((listing) => listing.market_location);
  assert.deepEqual([...new Set(markets)].sort(), ['Hassan Farmers Mandi', 'Mandya Rythu Bazaar']);
});
