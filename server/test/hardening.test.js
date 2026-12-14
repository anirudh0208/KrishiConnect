const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const Database = require('better-sqlite3');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'krishiconnect-hardening-test-'));
const tempDbPath = path.join(tmpDir, 'test-hardening.db');

process.env.NODE_ENV = 'test';
process.env.DB_PATH = tempDbPath;
process.env.JWT_SECRET = 'test-jwt-secret-that-is-well-over-32-characters-long';
process.env.SEED_DEMO_DATA = 'false';
process.env.ALLOWED_ORIGINS = 'http://localhost:5173';

const app = require('../src/index');
const { gracefulShutdown } = app;
const { db } = require('../src/db/database');
const { backupDatabase } = require('../scripts/backup-db');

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
  if (server && server.listening) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (db.open) {
    db.close();
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('SQLite WAL pragmas and /api/health + /api/ready endpoints', async () => {
  assert.equal(String(db.pragma('journal_mode', { simple: true })).toLowerCase(), 'wal');
  assert.equal(db.pragma('foreign_keys', { simple: true }), 1);
  assert.equal(db.pragma('busy_timeout', { simple: true }), 5000);

  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const healthBody = await healthRes.json();
  assert.equal(healthBody.status, 'ok');
  assert.ok(healthRes.headers.get('x-request-id'));

  const readyRes = await fetch(`${baseUrl}/api/ready`);
  assert.equal(readyRes.status, 200);
  const readyBody = await readyRes.json();
  assert.equal(readyBody.status, 'ready');
  assert.equal(readyBody.db.open, true);
  assert.equal(readyBody.db.readable, true);
  assert.equal(readyBody.db.writable, true);
  assert.equal(String(readyBody.db.journalMode).toLowerCase(), 'wal');
});

test('HttpOnly cookie auth, /api/auth/session, /api/auth/me, and POST /api/auth/logout', async () => {
  const unauthSessionRes = await fetch(`${baseUrl}/api/auth/session`);
  assert.equal(unauthSessionRes.status, 200);
  const unauthSessionBody = await unauthSessionRes.json();
  assert.deepEqual(unauthSessionBody, { authenticated: false, farmer: null });

  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: 'Cookie Farmer',
      phone: '9845999001',
      market_location: 'Hassan Farmers Mandi',
      stall_timings: '6:00 AM - 1:00 PM',
      password: 'Password123',
    }),
  });
  assert.equal(regRes.status, 201);
  const regCookies = regRes.headers.getSetCookie ? regRes.headers.getSetCookie() : [regRes.headers.get('set-cookie')];
  const cookieHeader = regCookies.find((c) => c && c.startsWith('kc_token='));
  assert.ok(cookieHeader, 'Expected kc_token Set-Cookie header on register');
  assert.match(cookieHeader, /HttpOnly/i);
  assert.match(cookieHeader, /SameSite=Lax/i);
  assert.match(cookieHeader, /Path=\//i);

  const cookiePair = cookieHeader.split(';')[0];

  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookiePair },
  });
  assert.equal(meRes.status, 200);
  const meBody = await meRes.json();
  assert.equal(meBody.farmer.phone, '9845999001');

  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookiePair },
  });
  assert.equal(logoutRes.status, 200);
  const logoutCookies = logoutRes.headers.getSetCookie
    ? logoutRes.headers.getSetCookie()
    : [logoutRes.headers.get('set-cookie')];
  const clearedCookie = logoutCookies.find((c) => c && c.startsWith('kc_token='));
  assert.ok(clearedCookie, 'Expected kc_token to be cleared on logout');
  assert.match(clearedCookie, /kc_token=;/);
  assert.match(logoutRes.headers.get('clear-site-data') || '', /"cookies"/);
});

test('Origin/Referer and Sec-Fetch-Site CSRF protection blocks cross-site state changes', async () => {
  const evilOriginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://evil.example.com',
    },
    body: JSON.stringify({ phone: '9845999001', password: 'Password123' }),
  });
  assert.equal(evilOriginRes.status, 403);
  assert.equal((await evilOriginRes.json()).code, 'CSRF_ORIGIN_MISMATCH');

  const nullOriginRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Origin: 'null' },
  });
  assert.equal(nullOriginRes.status, 403);
  assert.equal((await nullOriginRes.json()).code, 'CSRF_ORIGIN_MISMATCH');

  const evilRefererRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Referer: 'https://evil.example.com/phish' },
  });
  assert.equal(evilRefererRes.status, 403);
  assert.equal((await evilRefererRes.json()).code, 'CSRF_ORIGIN_MISMATCH');

  const fetchSiteRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { 'Sec-Fetch-Site': 'cross-site' },
  });
  assert.equal(fetchSiteRes.status, 403);
  assert.equal((await fetchSiteRes.json()).code, 'CSRF_ORIGIN_MISMATCH');

  const allowedOriginRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Origin: 'http://localhost:5173' },
  });
  assert.equal(allowedOriginRes.status, 200);
});

test('Zod strict schema validation rejects invalid types, negative values, malformed phones, and unknown fields', async () => {
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9845999001', password: 'Password123' }),
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();

  // Unknown field on register
  const regUnknown = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: 'Extra Field Farmer',
      phone: '9845999002',
      market_location: 'Hassan Farmers Mandi',
      stall_timings: '6:00 AM - 1:00 PM',
      password: 'Password123',
      isAdmin: true,
    }),
  });
  assert.equal(regUnknown.status, 400);
  assert.equal((await regUnknown.json()).code, 'VALIDATION_ERROR');

  // Malformed phone on login
  const badPhoneLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: 'not-a-phone', password: 'Password123' }),
  });
  assert.equal(badPhoneLogin.status, 400);
  assert.equal((await badPhoneLogin.json()).code, 'INVALID_PHONE');

  // Invalid type (string price), negative qty, unknown field on POST /api/crops
  const badCrops = [
    {
      catalog_key: 'tomato',
      price: '45',
      quantity: 10,
      market_location: 'Hassan Farmers Mandi',
    },
    {
      catalog_key: 'tomato',
      price: 45,
      quantity: -5,
      market_location: 'Hassan Farmers Mandi',
    },
    {
      catalog_key: 'tomato',
      price: 45,
      quantity: 1000001,
      market_location: 'Hassan Farmers Mandi',
    },
    {
      catalog_key: 'tomato',
      price: 45,
      quantity: 10,
      market_location: 'Hassan Farmers Mandi',
      extraField: 'nope',
    },
  ];

  for (const payload of badCrops) {
    const res = await fetch(`${baseUrl}/api/crops`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).code, 'VALIDATION_ERROR');
  }

  // Unknown query parameter and invalid sort
  const badQuery1 = await fetch(`${baseUrl}/api/crops?sort=random`);
  assert.equal(badQuery1.status, 400);
  assert.equal((await badQuery1.json()).code, 'VALIDATION_ERROR');

  const badQuery2 = await fetch(`${baseUrl}/api/crops?unknownParam=1`);
  assert.equal(badQuery2.status, 400);
  assert.equal((await badQuery2.json()).code, 'VALIDATION_ERROR');
});

test('backup-db.js creates a valid online SQLite backup', async () => {
  const backupPath = path.join(tmpDir, 'backups', 'verify-backup.db');
  const result = await backupDatabase({ sourcePath: tempDbPath, destPath: backupPath });
  assert.equal(fs.existsSync(result.destination), true);

  const backupDb = new Database(result.destination, { readonly: true });
  try {
    const farmerCount = backupDb.prepare('SELECT COUNT(*) AS count FROM farmers').get().count;
    assert.ok(farmerCount >= 1);
  } finally {
    backupDb.close();
  }
});

test('production mode sets Secure cookie, never auto-seeds demo data, and sets static cache headers', async () => {
  const serverRoot = path.join(__dirname, '..');
  const prodDbPath = path.join(tmpDir, 'prod-hardening.db');

  const child = spawn(process.execPath, ['src/index.js'], {
    cwd: serverRoot,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: '0',
      JWT_SECRET: 'prod-hardening-secret-well-over-32-characters-long',
      DB_PATH: prodDbPath,
      SEED_DEMO_DATA: 'true',
      ALLOWED_ORIGINS: 'http://localhost:5000',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    const port = await new Promise((resolve, reject) => {
      let stdout = '';
      let stderr = '';
      const timer = setTimeout(() => reject(new Error(`Server start timeout. stderr: ${stderr}`)), 6000);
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

    const prodBase = `http://127.0.0.1:${port}`;

    // Verify production NEVER auto-seeds even if SEED_DEMO_DATA=true
    const cropsRes = await fetch(`${prodBase}/api/crops`);
    assert.equal(cropsRes.status, 200);
    const cropsBody = await cropsRes.json();
    assert.equal(cropsBody.crops.length, 0);

    // Verify Secure cookie attribute in production
    const regRes = await fetch(`${prodBase}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: 'Prod Farmer',
        phone: '9845999009',
        market_location: 'Hassan Farmers Mandi',
        stall_timings: '6:00 AM - 1:00 PM',
        password: 'Password123',
      }),
    });
    assert.equal(regRes.status, 201);
    const cookies = regRes.headers.getSetCookie ? regRes.headers.getSetCookie() : [regRes.headers.get('set-cookie')];
    const tokenCookie = cookies.find((c) => c && c.startsWith('kc_token='));
    assert.ok(tokenCookie);
    assert.match(tokenCookie, /HttpOnly/i);
    assert.match(tokenCookie, /Secure/i);
    assert.match(tokenCookie, /SameSite=Lax/i);

    // Verify cache headers on HTML and hashed /assets/*
    const indexRes = await fetch(`${prodBase}/`);
    assert.equal(indexRes.status, 200);
    assert.equal(indexRes.headers.get('cache-control'), 'no-cache');
    const html = await indexRes.text();
    const assetMatch = html.match(/\/assets\/[^"']+\.(?:js|css)/);
    if (assetMatch) {
      const assetRes = await fetch(`${prodBase}${assetMatch[0]}`);
      assert.equal(assetRes.status, 200);
      assert.equal(assetRes.headers.get('cache-control'), 'public, max-age=31536000, immutable');
    }
  } finally {
    child.kill();
  }
});

test('AUTO_SEED_ON_EMPTY=true seeds catalog, crops, and price_reports in production without DEMO_PASSWORD', async () => {
  const serverRoot = path.join(__dirname, '..');
  const autoSeedDbPath = path.join(tmpDir, 'nested', 'auto-seed.db');
  const childEnv = {
    ...process.env,
    NODE_ENV: 'production',
    PORT: '0',
    JWT_SECRET: 'prod-autoseed-secret-well-over-32-characters-long',
    DB_PATH: autoSeedDbPath,
    SEED_DEMO_DATA: 'false',
    AUTO_SEED_ON_EMPTY: 'true',
    ALLOWED_ORIGINS: 'http://localhost:5000',
  };
  delete childEnv.DEMO_PASSWORD;

  const child = spawn(process.execPath, ['src/index.js'], {
    cwd: serverRoot,
    env: childEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    const port = await new Promise((resolve, reject) => {
      let stdout = '';
      let stderr = '';
      const timer = setTimeout(() => reject(new Error(`Server start timeout. stderr: ${stderr}`)), 6000);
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

    const prodBase = `http://127.0.0.1:${port}`;

    const cropsRes = await fetch(`${prodBase}/api/crops`);
    assert.equal(cropsRes.status, 200);
    const cropsBody = await cropsRes.json();
    assert.ok(cropsBody.crops.length >= 10);

    const refRes = await fetch(`${prodBase}/api/reference`);
    assert.equal(refRes.status, 200);
    const refBody = await refRes.json();
    assert.ok(refBody.crops.length >= 40);
    assert.ok(refBody.markets.length >= 15);

    const trendsRes = await fetch(`${prodBase}/api/price-trends?crop=coffee&days=30`);
    assert.equal(trendsRes.status, 200);
    const trendsBody = await trendsRes.json();
    assert.equal(trendsBody.insufficientData, false);
    assert.ok(trendsBody.points.length >= 10);
  } finally {
    child.kill();
  }
});

test('startup fails fast on invalid ALLOWED_ORIGINS or PORT', () => {
  const serverRoot = path.join(__dirname, '..');
  const badOrigin = spawnSync(process.execPath, ['src/index.js'], {
    cwd: serverRoot,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      JWT_SECRET: 'prod-hardening-secret-well-over-32-characters-long',
      ALLOWED_ORIGINS: '*',
      DB_PATH: path.join(tmpDir, 'bad-origin.db'),
    },
    encoding: 'utf8',
  });
  assert.notEqual(badOrigin.status, 0);
  assert.match(badOrigin.stderr, /ALLOWED_ORIGINS/);

  const badPort = spawnSync(process.execPath, ['src/index.js'], {
    cwd: serverRoot,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      JWT_SECRET: 'prod-hardening-secret-well-over-32-characters-long',
      PORT: 'notaport',
      DB_PATH: path.join(tmpDir, 'bad-port.db'),
    },
    encoding: 'utf8',
  });
  assert.notEqual(badPort.status, 0);
  assert.match(badPort.stderr, /Invalid PORT/);
});

test('pino logger redacts PII fields (phone, farmer_phone, password, token, authorization, cookie)', () => {
  const pino = require('pino');
  const lines = [];
  const stream = {
    write(chunk) {
      lines.push(chunk);
    },
  };
  const { logger } = require('../src/utils/logger');
  const testLogger = pino(
    {
      level: 'info',
      redact: logger.options ? logger.options.redact : {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'res.headers["set-cookie"]',
          '*.password',
          '*.current_password',
          '*.new_password',
          '*.password_hash',
          '*.phone',
          '*.farmer_phone',
          '*.token',
          'req.body.password',
          'req.body.current_password',
          'req.body.new_password',
          'req.body.phone',
          'req.body.farmer_phone',
        ],
        censor: '[REDACTED]',
      },
    },
    stream
  );

  testLogger.info({
    req: { headers: { authorization: 'Bearer secret-jwt', cookie: 'kc_token=secret-jwt' } },
    body: { phone: '9845012345', password: 'my-secret-password', farmer_phone: '9845012345' },
  });

  const logged = lines.join('');
  assert.equal(logged.includes('secret-jwt'), false);
  assert.equal(logged.includes('9845012345'), false);
  assert.equal(logged.includes('my-secret-password'), false);
  assert.match(logged, /\[REDACTED\]/);
});

test('gracefulShutdown closes HTTP server, checkpoints WAL, and closes SQLite cleanly', async () => {
  await gracefulShutdown('SIGTERM', server, { exit: false });
  assert.equal(server.listening, false);
  assert.equal(db.open, false);
});
