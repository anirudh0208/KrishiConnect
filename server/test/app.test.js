const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'krishiconnect-test-'));
const tempDbPath = path.join(tmpDir, 'test-market.db');

process.env.NODE_ENV = 'test';
process.env.DB_PATH = tempDbPath;
process.env.JWT_SECRET = 'test-jwt-secret-that-is-well-over-32-characters-long';
process.env.SEED_DEMO_DATA = 'false';

const app = require('../src/index');
const { db, normaliseCropKey } = require('../src/db/database');
const { todayIST, addDaysIST } = require('../src/utils/dates');

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  db.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('server refuses to start without a valid JWT_SECRET', () => {
  const serverRoot = path.join(__dirname, '..');
  const invalidSecrets = [
    '',
    'too-short-secret',
    'replace-with-a-strong-random-secret-key-at-least-32-chars',
  ];

  for (const secret of invalidSecrets) {
    const result = spawnSync(process.execPath, ['src/index.js'], {
      cwd: serverRoot,
      env: {
        ...process.env,
        NODE_ENV: 'production',
        JWT_SECRET: secret,
        DB_PATH: path.join(tmpDir, 'startup-check.db'),
        SEED_DEMO_DATA: 'false',
      },
      encoding: 'utf8',
    });

    assert.notEqual(result.status, 0, `Expected non-zero exit for invalid secret: "${secret}"`);
    assert.match(result.stderr, /Invalid JWT_SECRET/);
  }
});

test('todayIST returns the next calendar day for 2026-12-06T21:30:00Z', () => {
  assert.equal(todayIST(new Date('2026-12-06T21:30:00Z')), '2026-12-07');
  assert.equal(addDaysIST('2026-12-07', -3), '2026-12-04');
  assert.equal(addDaysIST('2026-12-07', 7), '2026-12-14');
});

test('does not seed demo data when SEED_DEMO_DATA is false', async () => {
  const res = await fetch(`${baseUrl}/api/crops`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body.crops, []);
});

test('register enforces 8-character password and creates farmer', async () => {
  const shortRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: 'Test Farmer',
      phone: '9876543210',
      market_location: 'Hassan Farmers Mandi',
      stall_timings: '6:00 AM - 1:00 PM',
      password: 'short77',
    }),
  });
  assert.equal(shortRes.status, 400);
  const shortBody = await shortRes.json();
  assert.equal(shortBody.code, 'WEAK_PASSWORD');

  const okRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: 'Test Farmer',
      phone: '9876543210',
      market_location: 'Hassan Farmers Mandi',
      stall_timings: '6:00 AM - 1:00 PM',
      password: 'Password123',
    }),
  });
  assert.equal(okRes.status, 201);
  const okBody = await okRes.json();
  assert.ok(okBody.token);
  assert.equal(okBody.farmer.phone, '9876543210');
});

test('phone privacy: list and detail payloads omit farmer_phone, /contact returns it', async () => {
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9876543210', password: 'Password123' }),
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();

  const createRes = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      crop_name: 'Tomatoes',
      category: 'Vegetables',
      price: 40,
      unit: 'kg',
      quantity: 50,
      status: 'Available',
      market_location: 'Hassan Farmers Mandi',
      description: 'Fresh harvest',
    }),
  });
  assert.equal(createRes.status, 201);
  const { crop: created } = await createRes.json();
  assert.equal(Object.hasOwn(created, 'farmer_phone'), false);

  const listRes = await fetch(`${baseUrl}/api/crops`);
  assert.equal(listRes.status, 200);
  const listBody = await listRes.json();
  assert.equal(listBody.crops.length, 1);
  assert.equal(Object.hasOwn(listBody.crops[0], 'farmer_phone'), false);

  const detailRes = await fetch(`${baseUrl}/api/crops/${created.id}`);
  assert.equal(detailRes.status, 200);
  const detailBody = await detailRes.json();
  assert.equal(Object.hasOwn(detailBody.crop, 'farmer_phone'), false);

  const myCropsRes = await fetch(`${baseUrl}/api/my-crops`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(myCropsRes.status, 200);
  const myCropsBody = await myCropsRes.json();
  assert.equal(myCropsBody.crops.length, 1);
  assert.equal(Object.hasOwn(myCropsBody.crops[0], 'farmer_phone'), false);

  const contactRes = await fetch(`${baseUrl}/api/crops/${created.id}/contact`);
  assert.equal(contactRes.status, 200);
  const contactBody = await contactRes.json();
  assert.deepEqual(contactBody, {
    farmer_name: 'Test Farmer',
    farmer_phone: '9876543210',
    stall_timings: '6:00 AM - 1:00 PM',
  });
});

test('password change rejects a wrong current password and updates with the right one', async () => {
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9876543210', password: 'Password123' }),
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();

  const wrongRes = await fetch(`${baseUrl}/api/auth/password`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      current_password: 'WrongPassword99',
      new_password: 'NewPassword123',
    }),
  });
  assert.equal(wrongRes.status, 400);
  const wrongBody = await wrongRes.json();
  assert.equal(wrongBody.code, 'WRONG_PASSWORD');

  const okRes = await fetch(`${baseUrl}/api/auth/password`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      current_password: 'Password123',
      new_password: 'NewPassword123',
    }),
  });
  assert.equal(okRes.status, 200);
  const okBody = await okRes.json();
  assert.ok(okBody.token);
  assert.match(okRes.headers.get('set-cookie') || '', /kc_token=/);

  // Prior JWT from before password change must be rejected immediately
  const staleMeRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(staleMeRes.status, 401);
  const staleMeBody = await staleMeRes.json();
  assert.equal(staleMeBody.code, 'AUTH_INVALID_TOKEN');

  // Refreshed JWT issued on password change remains valid
  const refreshedMeRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${okBody.token}` },
  });
  assert.equal(refreshedMeRes.status, 200);

  const newLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9876543210', password: 'NewPassword123' }),
  });
  assert.equal(newLoginRes.status, 200);
});

test('login is rate limited after 10 attempts', async () => {
  const targetPhone = '9111122222';
  for (let i = 0; i < 10; i += 1) {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: targetPhone, password: 'bad-password' }),
    });
    assert.equal(res.status, 401);
  }

  const limitedRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: targetPhone, password: 'bad-password' }),
  });
  assert.equal(limitedRes.status, 429);
  const limitedBody = await limitedRes.json();
  assert.equal(limitedBody.code, 'RATE_LIMITED');
});

test('helmet CSP allows self, fonts.googleapis.com and fonts.gstatic.com', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const csp = res.headers.get('content-security-policy') || '';
  assert.match(csp, /'self'/);
  assert.match(csp, /fonts\.googleapis\.com/);
  assert.match(csp, /fonts\.gstatic\.com/);

  const permissionsPolicy = res.headers.get('permissions-policy') || '';
  assert.match(permissionsPolicy, /camera=\(\)/);
  assert.match(permissionsPolicy, /geolocation=\(\)/);
  assert.match(permissionsPolicy, /microphone=\(self\)/);
});

test('reset-password.js resets a farmer password in SQLite', async () => {
  const serverRoot = path.join(__dirname, '..');
  const scriptResult = spawnSync(
    process.execPath,
    ['scripts/reset-password.js', '9876543210', 'AdminResetPass123'],
    {
      cwd: serverRoot,
      env: {
        ...process.env,
        DB_PATH: tempDbPath,
      },
      encoding: 'utf8',
    }
  );
  assert.equal(scriptResult.status, 0, scriptResult.stderr);
  assert.match(scriptResult.stdout, /Password updated/);

  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9876543210', password: 'AdminResetPass123' }),
  });
  assert.equal(loginRes.status, 200);
});

test('production mode serves built client/dist on non-/api GET and JSON 404 for unknown /api routes', async () => {
  const { spawn } = require('node:child_process');
  const serverRoot = path.join(__dirname, '..');
  const prodDbPath = path.join(tmpDir, 'prod-serve.db');

  const child = spawn(process.execPath, ['src/index.js'], {
    cwd: serverRoot,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: '0',
      JWT_SECRET: 'prod-test-secret-that-is-over-32-characters-long',
      DB_PATH: prodDbPath,
      SEED_DEMO_DATA: 'false',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    const port = await new Promise((resolve, reject) => {
      let stdout = '';
      let stderr = '';
      const timer = setTimeout(() => reject(new Error(`Server start timeout. stderr: ${stderr}`)), 5000);
      child.stdout.on('data', (chunk) => {
        stdout += chunk.toString();
        const match = stdout.match(/Server listening on http:\/\/0\.0\.0\.0:(\d+)/);
        if (match) {
          clearTimeout(timer);
          resolve(Number(match[1]));
        }
      });
      child.stderr.on('data', (chunk) => {
        stderr += chunk.toString();
      });
      child.on('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`Server exited early (${code}): ${stderr}`));
      });
    });

    const htmlRes = await fetch(`http://127.0.0.1:${port}/dashboard`);
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get('content-type') || '', /text\/html/);
    const html = await htmlRes.text();
    assert.match(html, /KrishiConnect/);

    const missingApiRes = await fetch(`http://127.0.0.1:${port}/api/does-not-exist`);
    assert.equal(missingApiRes.status, 404);
    const missingApiBody = await missingApiRes.json();
    assert.equal(missingApiBody.code, 'NOT_FOUND');
  } finally {
    child.kill();
  }
});

test('removed /api/predictions route returns 404 NOT_FOUND', async () => {
  const res = await fetch(`${baseUrl}/api/predictions?crop=tomato`);
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.equal(body.code, 'NOT_FOUND');
});

test('price_reports: two farmers keep separate rows, same farmer second edit overwrites only own row', async () => {
  // Register second farmer
  const reg2 = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: 'Second Farmer',
      phone: '9876543211',
      market_location: 'Hassan Farmers Mandi',
      stall_timings: '7:00 AM - 2:00 PM',
      password: 'Password123',
    }),
  });
  assert.equal(reg2.status, 201);
  const { token: token2, farmer: farmer2 } = await reg2.json();

  const login1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9876543210', password: 'AdminResetPass123' }),
  });
  const { token: token1, farmer: farmer1 } = await login1.json();

  // Farmer 2 creates Tomatoes at Hassan Mandi (same day as Farmer 1)
  const create2 = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token2}` },
    body: JSON.stringify({
      crop_name: '  TOMATOES ',
      category: 'Vegetables',
      price: 36,
      unit: 'kg',
      quantity: 30,
      market_location: 'Hassan Farmers Mandi',
    }),
  });
  assert.equal(create2.status, 201);
  const { crop: crop2 } = await create2.json();

  const today = todayIST();
  const rowsAfterTwo = db
    .prepare(
      `SELECT farmer_id, price FROM price_reports
       WHERE crop_key = ? AND market_location = 'Hassan Farmers Mandi' AND unit = 'kg' AND reported_date = ?
       ORDER BY farmer_id ASC`
    )
    .all(normaliseCropKey('Tomatoes'), today);

  assert.equal(rowsAfterTwo.length, 2);
  assert.deepEqual(
    rowsAfterTwo.map((r) => ({ farmer_id: r.farmer_id, price: r.price })),
    [
      { farmer_id: farmer1.id, price: 40 },
      { farmer_id: farmer2.id, price: 36 },
    ]
  );

  // Farmer 2 edits price to 38 -> overwrites only Farmer 2's row
  const quickEdit = await fetch(`${baseUrl}/api/crops/${crop2.id}/quick`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token2}` },
    body: JSON.stringify({ price: 38 }),
  });
  assert.equal(quickEdit.status, 200);

  const rowsAfterEdit = db
    .prepare(
      `SELECT farmer_id, price FROM price_reports
       WHERE crop_key = ? AND market_location = 'Hassan Farmers Mandi' AND unit = 'kg' AND reported_date = ?
       ORDER BY farmer_id ASC`
    )
    .all('tomatoes', today);

  assert.equal(rowsAfterEdit.length, 2);
  assert.deepEqual(
    rowsAfterEdit.map((r) => ({ farmer_id: r.farmer_id, price: r.price })),
    [
      { farmer_id: farmer1.id, price: 40 },
      { farmer_id: farmer2.id, price: 38 },
    ]
  );
});

test('outlier guard returns 422 PRICE_OUTLIER for 3800 vs median 38 and succeeds with confirm_price', async () => {
  const login1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9876543210', password: 'AdminResetPass123' }),
  });
  const { token: token1, farmer: farmer1 } = await login1.json();

  // Seed 3 reports across 2 farmers in the last 14 days for Potatoes/kg with median 38
  const yesterday = addDaysIST(todayIST(), -1);
  const twoDaysAgo = addDaysIST(todayIST(), -2);
  db.prepare(
    `INSERT OR IGNORE INTO price_reports (farmer_id, crop_key, crop_name, market_location, unit, price, reported_date, source)
     VALUES (?, 'potatoes', 'Potatoes', 'Hassan Farmers Mandi', 'kg', 38, ?, 'farmer')`
  ).run(farmer1.id, yesterday);
  db.prepare(
    `INSERT OR IGNORE INTO price_reports (farmer_id, crop_key, crop_name, market_location, unit, price, reported_date, source)
     VALUES (?, 'potatoes', 'Potatoes', 'Hassan Farmers Mandi', 'kg', 38, ?, 'farmer')`
  ).run(farmer1.id, twoDaysAgo);

  const reg3 = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: 'Third Farmer',
      phone: '9876543212',
      market_location: 'Mysuru Devaraja Market',
      stall_timings: '6:00 AM - 12:00 PM',
      password: 'Password123',
    }),
  });
  const { farmer: farmer3 } = await reg3.json();
  db.prepare(
    `INSERT OR IGNORE INTO price_reports (farmer_id, crop_key, crop_name, market_location, unit, price, reported_date, source)
     VALUES (?, 'potatoes', 'Potatoes', 'Mysuru Devaraja Market', 'kg', 38, ?, 'farmer')`
  ).run(farmer3.id, yesterday);

  const outlierRes = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
    body: JSON.stringify({
      crop_name: 'Potatoes',
      category: 'Vegetables',
      price: 3800,
      unit: 'kg',
      quantity: 20,
      market_location: 'Hassan Farmers Mandi',
    }),
  });
  assert.equal(outlierRes.status, 422);
  const outlierBody = await outlierRes.json();
  assert.equal(outlierBody.code, 'PRICE_OUTLIER');
  assert.equal(outlierBody.median, 38);

  const confirmedRes = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
    body: JSON.stringify({
      crop_name: 'Potatoes',
      category: 'Vegetables',
      price: 3800,
      unit: 'kg',
      quantity: 20,
      market_location: 'Hassan Farmers Mandi',
      confirm_price: true,
    }),
  });
  assert.equal(confirmedRes.status, 201);
});

test('outlier guard returns 422 PRICE_OUTLIER when >= 3 reference reports (farmer_id IS NULL) exist', async () => {
  const login1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9876543210', password: 'AdminResetPass123' }),
  });
  assert.equal(login1.status, 200);
  const { token: token1 } = await login1.json();

  for (const offset of [-1, -2, -3]) {
    db.prepare(
      `INSERT INTO price_reports (farmer_id, crop_key, crop_name, market_location, unit, price, reported_date, source)
       VALUES (NULL, 'okra', 'Ladies Finger (Okra)', 'Hassan Farmers Mandi', 'kg', 40, ?, 'demo')`
    ).run(addDaysIST(todayIST(), offset));
  }

  const outlierRes = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
    body: JSON.stringify({
      catalog_key: 'okra',
      price: 500,
      unit: 'kg',
      quantity: 10,
      market_location: 'Hassan Farmers Mandi',
    }),
  });
  assert.equal(outlierRes.status, 422);
  const outlierBody = await outlierRes.json();
  assert.equal(outlierBody.code, 'PRICE_OUTLIER');
  assert.equal(outlierBody.median, 40);

  const confirmedRes = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token1}` },
    body: JSON.stringify({
      catalog_key: 'okra',
      price: 500,
      unit: 'kg',
      quantity: 10,
      market_location: 'Hassan Farmers Mandi',
      confirm_price: true,
    }),
  });
  assert.equal(confirmedRes.status, 201);
});

test('quick stock endpoint: sold_out sets quantity 0, restock sets Available, updated_at ends with Z', async () => {
  const login1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9876543210', password: 'AdminResetPass123' }),
  });
  const { token } = await login1.json();

  const myRes = await fetch(`${baseUrl}/api/my-crops`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const { crops } = await myRes.json();
  const target = crops[0];
  assert.match(target.updated_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/);

  const soldOutRes = await fetch(`${baseUrl}/api/crops/${target.id}/quick`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ sold_out: true }),
  });
  assert.equal(soldOutRes.status, 200);
  const { crop: soldOutCrop } = await soldOutRes.json();
  assert.equal(soldOutCrop.quantity, 0);
  assert.equal(soldOutCrop.status, 'Sold Out');

  const restockRes = await fetch(`${baseUrl}/api/crops/${target.id}/quick`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ sold_out: false, quantity: 15 }),
  });
  assert.equal(restockRes.status, 200);
  const { crop: restockedCrop } = await restockRes.json();
  assert.equal(restockedCrop.quantity, 15);
  assert.equal(restockedCrop.status, 'Available');
});

test('validation rejects invalid date, unit, and length with 400, and LIKE search escapes %', async () => {
  const login1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9876543210', password: 'AdminResetPass123' }),
  });
  const { token } = await login1.json();

  const invalidCases = [
    {
      crop_name: 'Bad Unit Crop',
      category: 'Vegetables',
      price: 20,
      unit: 'ton',
      quantity: 10,
      market_location: 'Hassan Farmers Mandi',
    },
    {
      crop_name: 'Future Date Crop',
      category: 'Vegetables',
      price: 20,
      unit: 'kg',
      quantity: 10,
      harvest_date: addDaysIST(todayIST(), 2),
      market_location: 'Hassan Farmers Mandi',
    },
    {
      crop_name: 'Old Date Crop',
      category: 'Vegetables',
      price: 20,
      unit: 'kg',
      quantity: 10,
      harvest_date: addDaysIST(todayIST(), -400),
      market_location: 'Hassan Farmers Mandi',
    },
    {
      crop_name: 'x'.repeat(61),
      category: 'Vegetables',
      price: 20,
      unit: 'kg',
      quantity: 10,
      market_location: 'Hassan Farmers Mandi',
    },
    {
      crop_name: 'Long Desc',
      category: 'Vegetables',
      price: 20,
      unit: 'kg',
      quantity: 10,
      description: 'd'.repeat(301),
      market_location: 'Hassan Farmers Mandi',
    },
  ];

  for (const payload of invalidCases) {
    const res = await fetch(`${baseUrl}/api/crops`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    assert.equal(res.status, 400, `Expected 400 for ${payload.crop_name}`);
    const body = await res.json();
    assert.equal(body.code, 'VALIDATION_ERROR');
  }

  // Search for '%' returns 0 matches when no crop contains literal '%', then matches literal '%'
  const noMatchRes = await fetch(`${baseUrl}/api/crops?search=${encodeURIComponent('%')}`);
  assert.equal(noMatchRes.status, 200);
  const noMatchBody = await noMatchRes.json();
  assert.equal(noMatchBody.crops.length, 0);

  const literalCreate = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      crop_name: '100% Organic Ginger',
      category: 'Spices & Herbs',
      price: 120,
      unit: 'kg',
      quantity: 12,
      market_location: 'Hassan Farmers Mandi',
    }),
  });
  assert.equal(literalCreate.status, 201);

  const matchRes = await fetch(`${baseUrl}/api/crops?search=${encodeURIComponent('%')}`);
  assert.equal(matchRes.status, 200);
  const matchBody = await matchRes.json();
  assert.equal(matchBody.crops.length, 1);
  assert.equal(matchBody.crops[0].crop_name, '100% Organic Ginger');
});

test('register is rate limited after repeated attempts', async () => {
  let limitedBody = null;

  for (let i = 0; i < 8 && !limitedBody; i += 1) {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: `Rate Limit Farmer ${i}`,
        phone: `91000000${String(i).padStart(2, '0')}`,
        market_location: 'Hassan Farmers Mandi',
        stall_timings: '6:00 AM - 1:00 PM',
        password: 'Password123',
      }),
    });

    if (res.status === 429) {
      limitedBody = await res.json();
      break;
    }
    assert.ok([201, 409].includes(res.status), `Unexpected register status ${res.status}`);
  }

  assert.ok(limitedBody, 'Expected POST /api/auth/register to return 429 after repeated attempts');
  assert.equal(limitedBody.code, 'RATE_LIMITED');
});
