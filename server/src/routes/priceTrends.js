const express = require('express');
const { db, normaliseCropKey } = require('../db/database');
const { matchCatalogCropByText } = require('../db/referenceData');
const { todayIST, addDaysIST } = require('../utils/dates');

const router = express.Router();

const VALID_DAYS = new Set([7, 14, 30]);

function computeMedian(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

function selectMostFrequentUnit(rows) {
  const stats = new Map();
  for (const row of rows) {
    const unit = row.unit || 'kg';
    const date = row.reported_date || '';
    const entry = stats.get(unit) || { count: 0, latestDate: '' };
    entry.count += 1;
    if (date > entry.latestDate) {
      entry.latestDate = date;
    }
    stats.set(unit, entry);
  }

  let bestUnit = null;
  let bestCount = -1;
  let bestDate = '';
  for (const [unit, info] of stats.entries()) {
    if (
      info.count > bestCount ||
      (info.count === bestCount && info.latestDate > bestDate) ||
      (info.count === bestCount && info.latestDate === bestDate && unit < (bestUnit || ''))
    ) {
      bestUnit = unit;
      bestCount = info.count;
      bestDate = info.latestDate;
    }
  }
  return bestUnit || 'kg';
}

function buildTrendSummary(reportRows, defaultUnit = null) {
  if (!reportRows || reportRows.length === 0) {
    return {
      unit: defaultUnit,
      points: [],
      reportCount: 0,
      lastReportDate: null,
      changePercent: null,
      insufficientData: true,
    };
  }

  const chosenUnit = selectMostFrequentUnit(reportRows);
  const unitRows = reportRows.filter((r) => (r.unit || 'kg') === chosenUnit);

  const byDate = new Map();
  for (const row of unitRows) {
    const list = byDate.get(row.reported_date) || [];
    list.push(Number(row.price));
    byDate.set(row.reported_date, list);
  }

  const points = [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, prices]) => ({
      date,
      median: Number(computeMedian(prices).toFixed(2)),
      min: Number(Math.min(...prices).toFixed(2)),
      max: Number(Math.max(...prices).toFixed(2)),
      reportCount: prices.length,
    }));

  const reportCount = unitRows.length;
  const lastReportDate = points.length > 0 ? points[points.length - 1].date : null;
  const insufficientData = points.length < 3 || reportCount < 3;

  let changePercent = null;
  if (!insufficientData && points.length >= 2) {
    const firstMedian = points[0].median;
    const lastMedian = points[points.length - 1].median;
    if (firstMedian > 0) {
      changePercent = Number((((lastMedian - firstMedian) / firstMedian) * 100).toFixed(2));
    }
  }

  return {
    unit: chosenUnit,
    points,
    reportCount,
    lastReportDate,
    changePercent,
    insufficientData,
  };
}

router.get('/options', (req, res) => {
  const rows = db
    .prepare(
      `SELECT DISTINCT
         pr.crop_key,
         COALESCE(cat.name_en, pr.crop_name) AS name_en,
         cat.name_kn AS name_kn,
         pr.market_location,
         m.name_kn AS market_name_kn
       FROM price_reports pr
       LEFT JOIN crop_catalog cat ON cat.key = pr.crop_key
       LEFT JOIN markets m ON m.name_en = pr.market_location`
    )
    .all();

  const cropMap = new Map();
  const marketMap = new Map();
  const cropMarketsMap = new Map();

  for (const row of rows) {
    if (!cropMap.has(row.crop_key)) {
      cropMap.set(row.crop_key, {
        key: row.crop_key,
        name_en: row.name_en,
        name_kn: row.name_kn || null,
      });
    }
    if (!marketMap.has(row.market_location)) {
      marketMap.set(row.market_location, {
        name_en: row.market_location,
        name_kn: row.market_name_kn || null,
      });
    }
    if (!cropMarketsMap.has(row.crop_key)) {
      cropMarketsMap.set(row.crop_key, new Set());
    }
    cropMarketsMap.get(row.crop_key).add(row.market_location);
  }

  const crops = [...cropMap.values()].sort((a, b) => a.name_en.localeCompare(b.name_en));
  const markets = [...marketMap.values()].sort((a, b) => a.name_en.localeCompare(b.name_en));
  const cropMarkets = {};
  for (const [cropKey, locSet] of cropMarketsMap.entries()) {
    cropMarkets[cropKey] = [...locSet].sort((a, b) => a.localeCompare(b));
  }

  return res.json({ crops, markets, cropMarkets });
});

router.get('/', (req, res) => {
  const crop = String(req.query.crop || '').trim();
  const market = String(req.query.market || '').trim();
  const rawDays = req.query.days !== undefined ? String(req.query.days).trim() : '30';

  if (!crop) {
    return res.status(400).json({ error: 'Query parameter "crop" is required.', code: 'VALIDATION_ERROR' });
  }

  if (!/^\d+$/.test(rawDays) || !VALID_DAYS.has(Number(rawDays))) {
    return res.status(400).json({
      error: 'Query parameter "days" must be 7, 14, or 30.',
      code: 'VALIDATION_ERROR',
    });
  }
  const days = Number(rawDays);

  const normalizedKey = normaliseCropKey(crop);
  const catalogMatch = matchCatalogCropByText(db, crop);
  const candidateKeys =
    catalogMatch && catalogMatch.key !== normalizedKey
      ? [catalogMatch.key, normalizedKey]
      : [normalizedKey];

  const hasSpecificMarket = Boolean(
    market && market.toLowerCase() !== 'all' && market.toLowerCase() !== 'all markets'
  );
  const keyPlaceholders = candidateKeys.map(() => '?').join(', ');

  const today = todayIST();
  const cutoff = addDaysIST(today, -(days - 1));

  const rawReports = hasSpecificMarket
    ? db
        .prepare(
          `SELECT reported_date, price, unit
           FROM price_reports
           WHERE crop_key IN (${keyPlaceholders})
             AND LOWER(market_location) = LOWER(?)
             AND reported_date >= ?
             AND reported_date <= ?
           ORDER BY reported_date ASC`
        )
        .all(...candidateKeys, market, cutoff, today)
    : db
        .prepare(
          `SELECT reported_date, price, unit
           FROM price_reports
           WHERE crop_key IN (${keyPlaceholders})
             AND reported_date >= ?
             AND reported_date <= ?
           ORDER BY reported_date ASC`
        )
        .all(...candidateKeys, cutoff, today);

  const summary = buildTrendSummary(rawReports, catalogMatch ? catalogMatch.default_unit : null);
  return res.json(summary);
});

module.exports = router;
module.exports.buildTrendSummary = buildTrendSummary;
module.exports.computeMedian = computeMedian;
