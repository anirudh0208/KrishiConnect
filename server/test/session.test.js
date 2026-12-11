const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

function createStorageMock(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, val) {
      store.set(key, String(val));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

test('client refreshSessionProfile keeps token and farmer on simulated network failure and 5xx, clears on 401', async () => {
  const clientApiUrl = pathToFileURL(
    path.join(__dirname, '..', '..', 'client', 'src', 'services', 'api.js')
  ).href;
  const { todayIST: clientTodayIST, timeAgo, getStaleDays } = await import(
    pathToFileURL(path.join(__dirname, '..', '..', 'client', 'src', 'utils', 'dates.js')).href
  );
  assert.equal(clientTodayIST(new Date('2026-12-06T21:30:00Z')), '2026-12-07');
  const now = new Date('2026-12-07T12:00:00Z');
  assert.equal(timeAgo('2026-12-07T10:00:00Z', 'en', now), 'Updated 2 hrs ago');
  assert.equal(getStaleDays('2026-12-03T11:00:00Z', now), 4);
  assert.equal(getStaleDays('2026-12-05T12:00:00Z', now), 0);

  const events = [];
  const sampleFarmer = { id: 1, full_name: 'Ramesh', phone: '9845012345' };
  globalThis.localStorage = createStorageMock({
    lfmis_farmer_token: 'valid-token-123',
    lfmis_farmer_profile: JSON.stringify(sampleFarmer),
  });
  globalThis.window = {
    dispatchEvent(evt) {
      events.push(evt.type);
    },
  };

  const { apiRequest, getStoredToken, getStoredFarmer, refreshSessionProfile } = await import(clientApiUrl);

  let currentFarmer = getStoredFarmer();
  const setFarmer = (f) => {
    currentFarmer = f;
  };

  // 1. Simulated network failure -> keeps token and last known farmer
  globalThis.fetch = async () => {
    throw new TypeError('Failed to fetch');
  };
  await refreshSessionProfile({ setFarmer });
  assert.equal(getStoredToken(), 'valid-token-123');
  assert.deepEqual(currentFarmer, sampleFarmer);
  assert.deepEqual(events, []);

  // 2. Simulated 503 server error -> keeps token and last known farmer
  globalThis.fetch = async () => ({
    ok: false,
    status: 503,
    json: async () => ({ error: 'Service unavailable', code: 'UNAVAILABLE' }),
  });
  await refreshSessionProfile({ setFarmer });
  assert.equal(getStoredToken(), 'valid-token-123');
  assert.deepEqual(currentFarmer, sampleFarmer);
  assert.deepEqual(events, []);

  // 3. Simulated 401 -> clears token, clears farmer, and dispatches auth:expired
  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ error: 'Expired', code: 'AUTH_INVALID_TOKEN' }),
  });
  await refreshSessionProfile({ request: apiRequest, setFarmer });
  assert.equal(getStoredToken(), null);
  assert.equal(currentFarmer, null);
  assert.deepEqual(events, ['auth:expired']);
});
