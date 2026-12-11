const TOKEN_KEY = 'lfmis_farmer_token';
const FARMER_KEY = 'lfmis_farmer_profile';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getStoredFarmer() {
  try {
    const raw = localStorage.getItem(FARMER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredFarmer(farmer) {
  if (farmer) {
    localStorage.setItem(FARMER_KEY, JSON.stringify(farmer));
  } else {
    localStorage.removeItem(FARMER_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) {
      setStoredToken(null);
      setStoredFarmer(null);
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('auth:expired'));
      }
    }
    const error = new Error(data.error || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.code = data.code;
    error.data = data;
    if (data.median !== undefined) {
      error.median = data.median;
    }
    throw error;
  }

  return data;
}

export async function refreshSessionProfile({
  request = apiRequest,
  readToken = getStoredToken,
  writeToken = setStoredToken,
  writeFarmer = setStoredFarmer,
  setFarmer,
  setLoading,
} = {}) {
  const token = readToken();
  if (!token) {
    writeFarmer?.(null);
    setFarmer?.(null);
    setLoading?.(false);
    return null;
  }

  try {
    const data = await request('/auth/me');
    writeFarmer?.(data.farmer);
    setFarmer?.(data.farmer);
    return data.farmer;
  } catch (err) {
    if (err?.status === 401) {
      writeToken(null);
      writeFarmer?.(null);
      setFarmer?.(null);
    }
    // Keep token and last known farmer on network errors or 5xx
    return null;
  } finally {
    setLoading?.(false);
  }
}
