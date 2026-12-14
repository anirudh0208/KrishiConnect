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

test('client refreshSessionProfile uses HttpOnly cookies (no JWT in localStorage), keeps profile on network/5xx, clears on 401', async () => {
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
    lfmis_farmer_profile: JSON.stringify(sampleFarmer),
  });
  globalThis.window = {
    dispatchEvent(evt) {
      events.push(evt.type);
    },
  };

  const clientApi = await import(clientApiUrl);
  assert.equal(Object.hasOwn(clientApi, 'getStoredToken'), false);
  const { apiRequest, getStoredFarmer, refreshSessionProfile } = clientApi;

  let currentFarmer = getStoredFarmer();
  const setFarmer = (f) => {
    currentFarmer = f;
  };

  // 1. Simulated network failure -> keeps last known farmer cache
  globalThis.fetch = async (url, opts) => {
    assert.equal(opts.credentials, 'include');
    throw new TypeError('Failed to fetch');
  };
  await refreshSessionProfile({ setFarmer });
  assert.deepEqual(currentFarmer, sampleFarmer);
  assert.deepEqual(events, []);

  // 2. Simulated 503 server error -> keeps last known farmer cache
  globalThis.fetch = async (url, opts) => {
    assert.equal(opts.credentials, 'include');
    return {
      ok: false,
      status: 503,
      json: async () => ({ error: 'Service unavailable', code: 'UNAVAILABLE' }),
    };
  };
  await refreshSessionProfile({ setFarmer });
  assert.deepEqual(currentFarmer, sampleFarmer);
  assert.deepEqual(events, []);

  // 3. Simulated 401 -> clears cached farmer and dispatches auth:expired
  globalThis.fetch = async (url, opts) => {
    assert.equal(opts.credentials, 'include');
    return {
      ok: false,
      status: 401,
      json: async () => ({ error: 'Expired', code: 'AUTH_INVALID_TOKEN' }),
    };
  };
  await refreshSessionProfile({ request: apiRequest, setFarmer });
  assert.equal(getStoredFarmer(), null);
  assert.equal(currentFarmer, null);
  assert.deepEqual(events, ['auth:expired']);
});
