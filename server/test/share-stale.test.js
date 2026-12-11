const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'krishiconnect-share-stale-test-'));
const tempDbPath = path.join(tmpDir, 'test-share-stale.db');

process.env.NODE_ENV = 'test';
process.env.DB_PATH = tempDbPath;
process.env.JWT_SECRET = 'test-jwt-secret-that-is-well-over-32-characters-long';
process.env.SEED_DEMO_DATA = 'false';

const app = require('../src/index');
const { db } = require('../src/db/database');

let server;
let baseUrl;
let ownerToken;
let otherToken;
let listingId;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  const regOwner = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: 'Owner Farmer',
      phone: '9845100001',
      market_location: 'Hassan Farmers Mandi',
      stall_timings: '6:00 AM - 1:00 PM',
      password: 'Password123',
    }),
  });
  assert.equal(regOwner.status, 201);
  ownerToken = (await regOwner.json()).token;

  const regOther = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: 'Other Farmer',
      phone: '9845100002',
      market_location: 'Mysuru Devaraja Market',
      stall_timings: '7:00 AM - 2:00 PM',
      password: 'Password123',
    }),
  });
  assert.equal(regOther.status, 201);
  otherToken = (await regOther.json()).token;

  const createRes = await fetch(`${baseUrl}/api/crops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
    body: JSON.stringify({
      catalog_key: 'tomato',
      price: 40,
      quantity: 50,
      status: 'Available',
      market_location: 'Hassan Farmers Mandi',
      description: 'Farm fresh tomatoes',
    }),
  });
  assert.equal(createRes.status, 201);
  listingId = (await createRes.json()).crop.id;
});

test.after(async () => {
  delete process.env.STALE_HIDE_DAYS;
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  db.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('stale listings are excluded from public GET /api/crops unless includeStale=true, but present in /api/my-crops', async () => {
  // Backdate updated_at to 15 days ago (older than default 14 days)
  const fifteenDaysAgo = new Date(Date.now() - 15 * 86400000).toISOString();
  db.prepare('UPDATE crops SET updated_at = ? WHERE id = ?').run(fifteenDaysAgo, listingId);

  const publicRes = await fetch(`${baseUrl}/api/crops`);
  assert.equal(publicRes.status, 200);
  const publicBody = await publicRes.json();
  assert.equal(
    publicBody.crops.some((c) => c.id === listingId),
    false,
    'Stale listing should be hidden from public GET /api/crops'
  );
  assert.equal(publicBody.locations.includes('Hassan Farmers Mandi'), false);

  const includeStaleRes = await fetch(`${baseUrl}/api/crops?includeStale=true`);
  assert.equal(includeStaleRes.status, 200);
  const includeStaleBody = await includeStaleRes.json();
  assert.equal(
    includeStaleBody.crops.some((c) => c.id === listingId),
    true,
    'includeStale=true should return stale listing'
  );

  const myRes = await fetch(`${baseUrl}/api/my-crops`, {
    headers: { Authorization: `Bearer ${ownerToken}` },
  });
  assert.equal(myRes.status, 200);
  const myBody = await myRes.json();
  assert.equal(myBody.staleHideDays, 14);
  assert.equal(
    myBody.crops.some((c) => c.id === listingId),
    true,
    '/api/my-crops must always include stale listings'
  );
});

test('non-owner POST /api/crops/:id/confirm returns 403, unauthenticated returns 401, missing returns 404', async () => {
  const unauthRes = await fetch(`${baseUrl}/api/crops/${listingId}/confirm`, {
    method: 'POST',
  });
  assert.equal(unauthRes.status, 401);

  const nonOwnerRes = await fetch(`${baseUrl}/api/crops/${listingId}/confirm`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${otherToken}` },
  });
  assert.equal(nonOwnerRes.status, 403);
  const nonOwnerBody = await nonOwnerRes.json();
  assert.equal(nonOwnerBody.code, 'FORBIDDEN');

  const missingRes = await fetch(`${baseUrl}/api/crops/999999/confirm`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` },
  });
  assert.equal(missingRes.status, 404);
  const missingBody = await missingRes.json();
  assert.equal(missingBody.code, 'NOT_FOUND');
});

test('owner POST /api/crops/:id/confirm refreshes updated_at and unhides the listing', async () => {
  const beforeRow = db.prepare('SELECT updated_at FROM crops WHERE id = ?').get(listingId);
  const beforeMs = Date.parse(beforeRow.updated_at);

  const confirmRes = await fetch(`${baseUrl}/api/crops/${listingId}/confirm`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` },
  });
  assert.equal(confirmRes.status, 200);
  const confirmBody = await confirmRes.json();
  assert.match(confirmBody.crop.updated_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/);
  const afterMs = Date.parse(confirmBody.crop.updated_at);
  assert.ok(afterMs > beforeMs, 'updated_at should be refreshed to a newer timestamp');

  const publicRes = await fetch(`${baseUrl}/api/crops`);
  assert.equal(publicRes.status, 200);
  const publicBody = await publicRes.json();
  assert.equal(
    publicBody.crops.some((c) => c.id === listingId),
    true,
    'Confirmed listing should reappear in public GET /api/crops'
  );
});

test('STALE_HIDE_DAYS env configures public stale cutoff', async () => {
  const sixDaysAgo = new Date(Date.now() - 6 * 86400000).toISOString();
  db.prepare('UPDATE crops SET updated_at = ? WHERE id = ?').run(sixDaysAgo, listingId);

  process.env.STALE_HIDE_DAYS = '5';
  const hiddenRes = await fetch(`${baseUrl}/api/crops`);
  assert.equal(hiddenRes.status, 200);
  const hiddenBody = await hiddenRes.json();
  assert.equal(hiddenBody.crops.some((c) => c.id === listingId), false);

  process.env.STALE_HIDE_DAYS = '14';
  const visibleRes = await fetch(`${baseUrl}/api/crops`);
  assert.equal(visibleRes.status, 200);
  const visibleBody = await visibleRes.json();
  assert.equal(visibleBody.crops.some((c) => c.id === listingId), true);
});

test('GET /api/crops/:id works for valid id (without phone) and returns 404 for missing id', async () => {
  const validRes = await fetch(`${baseUrl}/api/crops/${listingId}`);
  assert.equal(validRes.status, 200);
  const validBody = await validRes.json();
  assert.equal(validBody.crop.id, listingId);
  assert.equal(validBody.crop.crop_name, 'Tomato');
  assert.equal(Object.hasOwn(validBody.crop, 'farmer_phone'), false);

  const contactRes = await fetch(`${baseUrl}/api/crops/${listingId}/contact`);
  assert.equal(contactRes.status, 200);
  const contactBody = await contactRes.json();
  assert.equal(contactBody.farmer_phone, '9845100001');

  const missingRes = await fetch(`${baseUrl}/api/crops/999999`);
  assert.equal(missingRes.status, 404);
  const missingBody = await missingRes.json();
  assert.equal(missingBody.code, 'NOT_FOUND');
});

test('stale listings are unreachable through /api/crops/:id and /contact, and confirm restores access', async () => {
  const twentyDaysAgo = new Date(Date.now() - 20 * 86400000).toISOString();
  db.prepare('UPDATE crops SET updated_at = ? WHERE id = ?').run(twentyDaysAgo, listingId);

  // Shared links must behave exactly like a deleted listing (this is the state
  // CropDetailPage maps to its "Listing not found" screen).
  const detailRes = await fetch(`${baseUrl}/api/crops/${listingId}`);
  assert.equal(detailRes.status, 404);
  assert.equal((await detailRes.json()).code, 'NOT_FOUND');

  // Phone numbers of hidden listings must not be readable.
  const contactRes = await fetch(`${baseUrl}/api/crops/${listingId}/contact`);
  assert.equal(contactRes.status, 404);
  assert.equal((await contactRes.json()).code, 'NOT_FOUND');

  // An explicit includeStale read still works for tooling/owners.
  const includeStaleRes = await fetch(`${baseUrl}/api/crops/${listingId}?includeStale=true`);
  assert.equal(includeStaleRes.status, 200);
  const includeStaleBody = await includeStaleRes.json();
  assert.equal(includeStaleBody.crop.id, listingId);
  assert.equal(Object.hasOwn(includeStaleBody.crop, 'farmer_phone'), false);

  // The owner keeps full access to their hidden listing.
  const myRes = await fetch(`${baseUrl}/api/my-crops`, {
    headers: { Authorization: `Bearer ${ownerToken}` },
  });
  assert.equal(myRes.status, 200);
  assert.equal((await myRes.json()).crops.some((c) => c.id === listingId), true);

  // Confirming still works on a hidden listing and un-hides it again.
  const confirmRes = await fetch(`${baseUrl}/api/crops/${listingId}/confirm`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${ownerToken}` },
  });
  assert.equal(confirmRes.status, 200);

  const detailAfterRes = await fetch(`${baseUrl}/api/crops/${listingId}`);
  assert.equal(detailAfterRes.status, 200);

  const contactAfterRes = await fetch(`${baseUrl}/api/crops/${listingId}/contact`);
  assert.equal(contactAfterRes.status, 200);
  assert.equal((await contactAfterRes.json()).farmer_phone, '9845100001');
});

test('client /crop/:id route matches and CropDetailPage renders valid listing and 404 state', async () => {
  const clientDir = path.join(__dirname, '..', '..', 'client');
  const esbuildPath = pathToFileURL(path.join(clientDir, 'node_modules', 'esbuild', 'lib', 'main.js')).href;
  const reactPath = pathToFileURL(path.join(clientDir, 'node_modules', 'react', 'index.js')).href;
  const routerPath = pathToFileURL(path.join(clientDir, 'node_modules', 'react-router-dom', 'dist', 'index.mjs')).href;
  const jsxRuntimeUrl = pathToFileURL(path.join(clientDir, 'node_modules', 'react', 'jsx-runtime.js')).href;

  const esbuild = await import(esbuildPath);
  const { createRoutesFromElements, matchRoutes } = await import(routerPath);

  const outFile = path.join(tmpDir, 'crop-route-check.mjs');
  await esbuild.build({
    entryPoints: [path.join(clientDir, 'src', 'App.jsx')],
    bundle: true,
    format: 'esm',
    outfile: outFile,
    jsx: 'automatic',
    plugins: [
      {
        name: 'stub-app-deps',
        setup(build) {
          build.onResolve({ filter: /^react(-router-dom)?$/ }, (args) => {
            if (args.path === 'react') return { path: 'react', external: true };
            if (args.path === 'react-router-dom') return { path: 'react-router-dom', external: true };
            return null;
          });
          build.onResolve({ filter: /^react\/jsx-runtime$/ }, () => ({
            path: 'react/jsx-runtime',
            external: true,
          }));
          build.onResolve({ filter: /^\.\/(pages|components|context)\// }, (args) => ({
            path: args.path,
            namespace: 'stub-ui',
          }));
          build.onLoad({ filter: /.*/, namespace: 'stub-ui' }, () => ({
            contents: `
              export default function Stub() { return null; }
              export function AuthProvider({ children }) { return children; }
              export function ToastProvider({ children }) { return children; }
              export function LanguageProvider({ children }) { return children; }
              export function useLanguage() { return { t: (k) => k }; }
            `,
            loader: 'js',
          }));
        },
      },
    ],
  });

  let code = fs.readFileSync(outFile, 'utf8');
  code = code
    .replaceAll('"react"', JSON.stringify(reactPath))
    .replaceAll('"react/jsx-runtime"', JSON.stringify(jsxRuntimeUrl))
    .replaceAll('"react-router-dom"', JSON.stringify(routerPath));
  fs.writeFileSync(outFile, code, 'utf8');

  const { AppRoutes } = await import(pathToFileURL(outFile).href);
  const routeTree = AppRoutes();
  const routes = createRoutesFromElements(routeTree.props.children);

  const cropMatch = matchRoutes(routes, `/crop/${listingId}`);
  assert.ok(cropMatch && cropMatch.length === 1);
  assert.equal(cropMatch[0].params.id, String(listingId));

  // Verify client apiRequest against real server for valid id and 404 id
  globalThis.localStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  };
  const realFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const url = typeof input === 'string' && input.startsWith('/api') ? `${baseUrl}${input}` : input;
    return realFetch(url, init);
  };

  try {
    const { apiRequest } = await import(
      pathToFileURL(path.join(clientDir, 'src', 'services', 'api.js')).href
    );
    const validData = await apiRequest(`/crops/${listingId}`);
    assert.equal(validData.crop.id, listingId);
    assert.equal(Object.hasOwn(validData.crop, 'farmer_phone'), false);

    await assert.rejects(
      () => apiRequest('/crops/999999'),
      (err) => err.status === 404 && err.code === 'NOT_FOUND'
    );
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('shareCropListing uses navigator.share when available and falls back to wa.me with localized text and URL', async () => {
  const clientDir = path.join(__dirname, '..', '..', 'client');
  const { shareCropListing, buildCropShareData } = await import(
    pathToFileURL(path.join(clientDir, 'src', 'utils', 'share.js')).href
  );

  const sampleCrop = {
    id: 42,
    crop_name: 'Tomato',
    name_kn: 'ಟೊಮೇಟೊ',
    price: 40,
    unit: 'kg',
    market_location: 'Hassan Farmers Mandi',
    market_name_kn: 'ಹಾಸನ ರೈತ ಮಂಡಿ',
  };

  const enDict = {
    shareListingSummary: 'Fresh {crop} at {price}/{unit} - {market}',
    shareListingText: 'Fresh {crop} at {price}/{unit} - {market}: {url}',
  };
  const knDict = {
    shareListingSummary: 'ತಾಜಾ {crop} {price}/{unit} ದರದಲ್ಲಿ - {market}',
    shareListingText: 'ತಾಜಾ {crop} {price}/{unit} ದರದಲ್ಲಿ - {market}: {url}',
  };

  const prevWindow = globalThis.window;
  const prevNavigator = globalThis.navigator;

  try {
    const openedUrls = [];
    const sharedPayloads = [];

    globalThis.window = {
      location: { origin: 'https://krishiconnect.example' },
      open: (url) => openedUrls.push(url),
    };

    // 1. navigator.share available -> uses Web Share API
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        share: async (payload) => {
          sharedPayloads.push(payload);
        },
      },
    });

    const webShareRes = await shareCropListing({
      crop: sampleCrop,
      lang: 'en',
      t: (k) => enDict[k],
    });
    assert.equal(webShareRes.method, 'web-share');
    assert.equal(sharedPayloads.length, 1);
    assert.equal(sharedPayloads[0].url, 'https://krishiconnect.example/crop/42');
    assert.equal(sharedPayloads[0].text, 'Fresh Tomato at ₹40/kg - Hassan Farmers Mandi');
    assert.equal(openedUrls.length, 0);

    // 2. navigator.share unavailable -> falls back to https://wa.me/?text=
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {},
    });

    const waEnRes = await shareCropListing({
      crop: sampleCrop,
      lang: 'en',
      t: (k) => enDict[k],
    });
    assert.equal(waEnRes.method, 'whatsapp');
    assert.equal(openedUrls.length, 1);
    assert.match(openedUrls[0], /^https:\/\/wa\.me\/\?text=/);
    const decodedEn = decodeURIComponent(openedUrls[0].replace('https://wa.me/?text=', ''));
    assert.equal(
      decodedEn,
      'Fresh Tomato at ₹40/kg - Hassan Farmers Mandi: https://krishiconnect.example/crop/42'
    );

    const knData = buildCropShareData({
      crop: sampleCrop,
      lang: 'kn',
      t: (k) => knDict[k],
      origin: 'https://krishiconnect.example',
    });
    assert.equal(
      knData.text,
      'ತಾಜಾ ಟೊಮೇಟೊ ₹40/kg ದರದಲ್ಲಿ - ಹಾಸನ ರೈತ ಮಂಡಿ: https://krishiconnect.example/crop/42'
    );
  } finally {
    globalThis.window = prevWindow;
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: prevNavigator,
    });
  }
});
