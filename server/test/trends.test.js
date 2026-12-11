const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'krishiconnect-trends-test-'));
const tempDbPath = path.join(tmpDir, 'test-trends.db');

process.env.NODE_ENV = 'test';
process.env.DB_PATH = tempDbPath;
process.env.JWT_SECRET = 'test-jwt-secret-that-is-well-over-32-characters-long';
process.env.SEED_DEMO_DATA = 'false';

const app = require('../src/index');
const { db } = require('../src/db/database');
const { todayIST, addDaysIST } = require('../src/utils/dates');

let server;
let baseUrl;

function insertReport({ cropKey, cropName, market, unit = 'kg', price, date, source = 'demo' }) {
  db.prepare(
    `INSERT INTO price_reports (farmer_id, crop_key, crop_name, market_location, unit, price, reported_date, source)
     VALUES (NULL, ?, ?, ?, ?, ?, ?, ?)`
  ).run(cropKey, cropName, market, unit, price, date, source);
}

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

test('price-trends validates crop and days parameters', async () => {
  const missingCrop = await fetch(`${baseUrl}/api/price-trends`);
  assert.equal(missingCrop.status, 400);
  const missingBody = await missingCrop.json();
  assert.equal(missingBody.code, 'VALIDATION_ERROR');

  const invalidDays = await fetch(`${baseUrl}/api/price-trends?crop=tomato&days=10`);
  assert.equal(invalidDays.status, 400);
  const daysBody = await invalidDays.json();
  assert.equal(daysBody.code, 'VALIDATION_ERROR');
});

test('price-trends computes daily median, min, max, reportCount, and changePercent', async () => {
  const today = todayIST();
  const day1 = addDaysIST(today, -4);
  const day2 = addDaysIST(today, -2);
  const day3 = today;

  // Day 1: 4 reports (30, 40, 50, 100) -> even count median (40+50)/2 = 45, min=30, max=100
  insertReport({ cropKey: 'tomato', cropName: 'Tomato', market: 'Hassan Farmers Mandi', price: 30, date: day1 });
  insertReport({ cropKey: 'tomato', cropName: 'Tomato', market: 'Mandya Rythu Bazaar', price: 40, date: day1 });
  insertReport({ cropKey: 'tomato', cropName: 'Tomato', market: 'Mysuru Devaraja Market', price: 50, date: day1 });
  insertReport({ cropKey: 'tomato', cropName: 'Tomato', market: 'Kolar Tomato Market', price: 100, date: day1 });

  // Day 2: 3 reports (48, 52, 60) -> odd count median 52, min=48, max=60
  insertReport({ cropKey: 'tomato', cropName: 'Tomato', market: 'Hassan Farmers Mandi', price: 48, date: day2 });
  insertReport({ cropKey: 'tomato', cropName: 'Tomato', market: 'Mandya Rythu Bazaar', price: 52, date: day2 });
  insertReport({ cropKey: 'tomato', cropName: 'Tomato', market: 'Kolar Tomato Market', price: 60, date: day2 });

  // Day 3: 1 report (54) -> median=54, min=54, max=54
  insertReport({ cropKey: 'tomato', cropName: 'Tomato', market: 'Hassan Farmers Mandi', price: 54, date: day3 });

  const res = await fetch(`${baseUrl}/api/price-trends?crop=tomato&market=all&days=7`);
  assert.equal(res.status, 200);
  const body = await res.json();

  assert.equal(body.unit, 'kg');
  assert.equal(body.insufficientData, false);
  assert.equal(body.reportCount, 8);
  assert.equal(body.lastReportDate, day3);
  // Change from day1 median (45) to day3 median (54): +20%
  assert.equal(body.changePercent, 20);
  assert.deepEqual(body.points, [
    { date: day1, median: 45, min: 30, max: 100, reportCount: 4 },
    { date: day2, median: 52, min: 48, max: 60, reportCount: 3 },
    { date: day3, median: 54, min: 54, max: 54, reportCount: 1 },
  ]);

  // Verify specific market filter & negative/positive change
  const marketRes = await fetch(
    `${baseUrl}/api/price-trends?crop=tomato&market=${encodeURIComponent('Hassan Farmers Mandi')}&days=7`
  );
  assert.equal(marketRes.status, 200);
  const marketBody = await marketRes.json();
  assert.equal(marketBody.reportCount, 3);
  assert.equal(marketBody.insufficientData, false);
  // 30 -> 54 is +80%
  assert.equal(marketBody.changePercent, 80);

  // Also test 14-day vs 7-day window filtering with an older day (-10)
  const oldDay = addDaysIST(today, -10);
  insertReport({ cropKey: 'tomato', cropName: 'Tomato', market: 'Hassan Farmers Mandi', price: 60, date: oldDay });

  const res14 = await fetch(
    `${baseUrl}/api/price-trends?crop=tomato&market=${encodeURIComponent('Hassan Farmers Mandi')}&days=14`
  );
  const body14 = await res14.json();
  assert.equal(body14.reportCount, 4);
  assert.equal(body14.points[0].date, oldDay);
  // 60 -> 54 is -10%
  assert.equal(body14.changePercent, -10);
});

test('price-trends enforces insufficientData rules (<3 distinct days or <3 reports)', async () => {
  const today = todayIST();
  const yesterday = addDaysIST(today, -1);

  // Case 1: 4 reports across only 2 distinct days -> insufficientData=true, changePercent=null
  insertReport({ cropKey: 'carrot', cropName: 'Carrot', market: 'Hassan Farmers Mandi', price: 30, date: yesterday });
  insertReport({ cropKey: 'carrot', cropName: 'Carrot', market: 'Mandya Rythu Bazaar', price: 35, date: yesterday });
  insertReport({ cropKey: 'carrot', cropName: 'Carrot', market: 'Hassan Farmers Mandi', price: 40, date: today });
  insertReport({ cropKey: 'carrot', cropName: 'Carrot', market: 'Mandya Rythu Bazaar', price: 42, date: today });

  const twoDaysRes = await fetch(`${baseUrl}/api/price-trends?crop=carrot&days=7`);
  assert.equal(twoDaysRes.status, 200);
  const twoDaysBody = await twoDaysRes.json();
  assert.equal(twoDaysBody.reportCount, 4);
  assert.equal(twoDaysBody.points.length, 2);
  assert.equal(twoDaysBody.insufficientData, true);
  assert.equal(twoDaysBody.changePercent, null);

  // Case 2: 2 reports across 2 distinct days -> insufficientData=true, changePercent=null
  insertReport({ cropKey: 'beetroot', cropName: 'Beetroot', market: 'Hassan Farmers Mandi', price: 28, date: yesterday });
  insertReport({ cropKey: 'beetroot', cropName: 'Beetroot', market: 'Hassan Farmers Mandi', price: 32, date: today });

  const twoReportsRes = await fetch(`${baseUrl}/api/price-trends?crop=beetroot&days=7`);
  assert.equal(twoReportsRes.status, 200);
  const twoReportsBody = await twoReportsRes.json();
  assert.equal(twoReportsBody.reportCount, 2);
  assert.equal(twoReportsBody.insufficientData, true);
  assert.equal(twoReportsBody.changePercent, null);

  // Case 3: 0 reports -> insufficientData=true, changePercent=null, points=[]
  const zeroRes = await fetch(`${baseUrl}/api/price-trends?crop=radish&days=30`);
  assert.equal(zeroRes.status, 200);
  const zeroBody = await zeroRes.json();
  assert.equal(zeroBody.reportCount, 0);
  assert.equal(zeroBody.lastReportDate, null);
  assert.deepEqual(zeroBody.points, []);
  assert.equal(zeroBody.insufficientData, true);
  assert.equal(zeroBody.changePercent, null);
});

test('price-trends isolates most frequent unit and never mixes kg and quintal', async () => {
  const today = todayIST();
  const d1 = addDaysIST(today, -3);
  const d2 = addDaysIST(today, -2);
  const d3 = addDaysIST(today, -1);

  // 4 kg reports across 3 days, plus 1 quintal report on d3 and 1 quintal report on today
  insertReport({ cropKey: 'onion', cropName: 'Onion', market: 'Market A', unit: 'kg', price: 30, date: d1 });
  insertReport({ cropKey: 'onion', cropName: 'Onion', market: 'Market A', unit: 'kg', price: 34, date: d2 });
  insertReport({ cropKey: 'onion', cropName: 'Onion', market: 'Market A', unit: 'kg', price: 38, date: d3 });
  insertReport({ cropKey: 'onion', cropName: 'Onion', market: 'Market B', unit: 'kg', price: 42, date: d3 });
  insertReport({ cropKey: 'onion', cropName: 'Onion', market: 'Market C', unit: 'quintal', price: 4000, date: d3 });
  insertReport({ cropKey: 'onion', cropName: 'Onion', market: 'Market C', unit: 'quintal', price: 4500, date: today });

  const res = await fetch(`${baseUrl}/api/price-trends?crop=onion&days=7`);
  assert.equal(res.status, 200);
  const body = await res.json();

  assert.equal(body.unit, 'kg');
  assert.equal(body.reportCount, 4);
  assert.equal(body.lastReportDate, d3);
  assert.equal(body.insufficientData, false);
  // 30 -> 40 is +33.33%
  assert.equal(body.changePercent, 33.33);
  assert.deepEqual(body.points, [
    { date: d1, median: 30, min: 30, max: 30, reportCount: 1 },
    { date: d2, median: 34, min: 34, max: 34, reportCount: 1 },
    { date: d3, median: 40, min: 38, max: 42, reportCount: 2 },
  ]);

  // Also test when minority unit keeps an otherwise <3-day crop insufficient
  insertReport({ cropKey: 'garlic', cropName: 'Garlic', market: 'Market A', unit: 'kg', price: 120, date: d1 });
  insertReport({ cropKey: 'garlic', cropName: 'Garlic', market: 'Market B', unit: 'kg', price: 130, date: d1 });
  insertReport({ cropKey: 'garlic', cropName: 'Garlic', market: 'Market A', unit: 'kg', price: 140, date: d2 });
  insertReport({ cropKey: 'garlic', cropName: 'Garlic', market: 'Market C', unit: 'quintal', price: 13500, date: d3 });

  const garlicRes = await fetch(`${baseUrl}/api/price-trends?crop=garlic&days=7`);
  const garlicBody = await garlicRes.json();
  assert.equal(garlicBody.unit, 'kg');
  assert.equal(garlicBody.reportCount, 3);
  assert.equal(garlicBody.points.length, 2);
  assert.equal(garlicBody.insufficientData, true);
  assert.equal(garlicBody.changePercent, null);
});

test('GET /api/price-trends/options returns crops and markets that have reports', async () => {
  const res = await fetch(`${baseUrl}/api/price-trends/options`);
  assert.equal(res.status, 200);
  const body = await res.json();

  assert.ok(Array.isArray(body.crops));
  assert.ok(Array.isArray(body.markets));
  const tomatoOpt = body.crops.find((c) => c.key === 'tomato');
  assert.ok(tomatoOpt);
  assert.equal(tomatoOpt.name_en, 'Tomato');
  assert.equal(tomatoOpt.name_kn, 'ಟೊಮೇಟೊ');

  const radishOpt = body.crops.find((c) => c.key === 'radish');
  assert.equal(radishOpt, undefined, 'Crops with zero reports must not appear in options');

  const hassanMarket = body.markets.find((m) => m.name_en === 'Hassan Farmers Mandi');
  assert.ok(hassanMarket);
  assert.equal(hassanMarket.name_kn, 'ಹಾಸನ ರೈತ ಮಂಡಿ');
});

test('client /forecast route redirects to /trends', async () => {
  const clientDir = path.join(__dirname, '..', '..', 'client');
  const esbuildPath = pathToFileURL(path.join(clientDir, 'node_modules', 'esbuild', 'lib', 'main.js')).href;
  const reactPath = pathToFileURL(path.join(clientDir, 'node_modules', 'react', 'index.js')).href;
  const routerPath = pathToFileURL(path.join(clientDir, 'node_modules', 'react-router-dom', 'dist', 'index.mjs')).href;

  const esbuild = await import(esbuildPath);
  const React = (await import(reactPath)).default;
  const { Navigate, createRoutesFromElements, matchRoutes } = await import(routerPath);

  const outFile = path.join(tmpDir, 'app-routes.mjs');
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

  // Rewrite bare external imports to absolute file:// URLs so Node resolves them from tmpDir
  let code = fs.readFileSync(outFile, 'utf8');
  const jsxRuntimeUrl = pathToFileURL(
    path.join(clientDir, 'node_modules', 'react', 'jsx-runtime.js')
  ).href;
  code = code
    .replaceAll('"react"', JSON.stringify(reactPath))
    .replaceAll('"react/jsx-runtime"', JSON.stringify(jsxRuntimeUrl))
    .replaceAll('"react-router-dom"', JSON.stringify(routerPath));
  fs.writeFileSync(outFile, code, 'utf8');

  const { AppRoutes } = await import(pathToFileURL(outFile).href);
  const routeTree = AppRoutes();
  const routes = createRoutesFromElements(routeTree.props.children);

  const forecastMatch = matchRoutes(routes, '/forecast');
  assert.ok(forecastMatch && forecastMatch.length === 1);
  const redirectEl = forecastMatch[0].route.element;
  assert.equal(redirectEl.type, Navigate);
  assert.equal(redirectEl.props.to, '/trends');
  assert.equal(redirectEl.props.replace, true);

  const trendsMatch = matchRoutes(routes, '/trends');
  assert.ok(trendsMatch && trendsMatch.length === 1);
});
