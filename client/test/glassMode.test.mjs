import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GLASS_STORAGE_KEY,
  applyGlassMode,
  getGlassMode,
  readGlassOverride,
} from '../src/utils/glassMode.js';

const CHROMIUM = [{ brand: 'Chromium', version: '141' }];

function env(overrides = {}) {
  return {
    width: 1300,
    hasBackdropFilter: true,
    brands: CHROMIUM,
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/141.0.0.0 Safari/537.36',
    deviceMemory: 8,
    hardwareConcurrency: 8,
    ...overrides,
  };
}

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, value),
    map,
  };
}

test('full: wide Chromium viewport with backdrop support and capable hardware', () => {
  assert.equal(getGlassMode(env()), 'full');
  assert.equal(getGlassMode(env({ brands: [{ brand: 'Microsoft Edge' }] })), 'full');
  assert.equal(getGlassMode(env({ brands: undefined })), 'full'); // UA fallback says Chrome
});

test('off: no backdrop-filter support, reduced transparency or forced colours', () => {
  assert.equal(getGlassMode(env({ hasBackdropFilter: false })), 'off');
  assert.equal(getGlassMode(env({ reducedTransparency: true })), 'off');
  assert.equal(getGlassMode(env({ forcedColors: true })), 'off');
  assert.equal(getGlassMode({}), 'off');
  // off wins over everything else, including a QA-friendly wide Chromium desktop
  assert.equal(getGlassMode(env({ reducedTransparency: true, width: 1600 })), 'off');
});

test('lite: viewports under 768px', () => {
  assert.equal(getGlassMode(env({ width: 390 })), 'lite');
  assert.equal(getGlassMode(env({ width: 767 })), 'lite');
  assert.equal(getGlassMode(env({ width: 768 })), 'full');
});

test('lite: reduced motion, Safari/Firefox and low-end devices', () => {
  assert.equal(getGlassMode(env({ reducedMotion: true })), 'lite');
  assert.equal(getGlassMode(env({ brands: undefined, userAgent: 'Mozilla/5.0 Gecko/20100101 Firefox/133.0' })), 'lite');
  assert.equal(getGlassMode(env({ brands: [{ brand: 'Chromium' }], deviceMemory: 2 })), 'lite');
  assert.equal(getGlassMode(env({ brands: [{ brand: 'Chromium' }], hardwareConcurrency: 2 })), 'lite');
  // the capability thresholds are inclusive of the minimum
  assert.equal(getGlassMode(env({ deviceMemory: 4 })), 'full');
  assert.equal(getGlassMode(env({ hardwareConcurrency: 4 })), 'full');
});

test('readGlassOverride: query wins, is remembered, and ignores unknown values', () => {
  const storage = fakeStorage();
  assert.equal(readGlassOverride('?glass=off', storage), 'off');
  assert.equal(storage.getItem(GLASS_STORAGE_KEY), 'off');

  // remembered for the session when no query value is present
  assert.equal(readGlassOverride('', storage), 'off');

  // unknown values do not override and do not erase the stored mode
  assert.equal(readGlassOverride('?glass=ultra', storage), 'off');
  assert.equal(readGlassOverride('?glass=', storage), 'off');

  assert.equal(readGlassOverride('', fakeStorage()), null);
  assert.equal(readGlassOverride('?glass=full', null), 'full');
  assert.equal(readGlassOverride('?glass=lite', fakeStorage({ [GLASS_STORAGE_KEY]: 'full' })), 'lite');
});

test('readGlassOverride: unavailable storage degrades to the query value only', () => {
  const throwing = {
    getItem() {
      throw new Error('denied');
    },
    setItem() {
      throw new Error('denied');
    },
  };
  assert.equal(readGlassOverride('?glass=full', throwing), 'full');
  assert.equal(readGlassOverride('', throwing), null);
});

test('applyGlassMode writes data-glass and falls back to lite for unknown input', () => {
  const root = {
    attrs: {},
    setAttribute(key, value) {
      this.attrs[key] = value;
    },
  };
  applyGlassMode('full', root);
  assert.equal(root.attrs['data-glass'], 'full');
  applyGlassMode('off', root);
  assert.equal(root.attrs['data-glass'], 'off');
  applyGlassMode('nonsense', root);
  assert.equal(root.attrs['data-glass'], 'lite');
  applyGlassMode('full', null);
});
