const FARMER_KEY = 'lfmis_farmer_profile';

export function getStoredFarmer() {
  try {
    const raw = localStorage.getItem(FARMER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredFarmer(farmer) {
  try {
    if (farmer) {
      localStorage.setItem(FARMER_KEY, JSON.stringify(farmer));
    } else {
      localStorage.removeItem(FARMER_KEY);
    }
  } catch {
    // Ignore storage quota or private-mode access errors
  }
}

export async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login' && path !== '/auth/register') {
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
  writeFarmer = setStoredFarmer,
  setFarmer,
  setLoading,
} = {}) {
  try {
    const data = await request('/auth/session');
    const nextFarmer = data?.authenticated === false ? null : data?.farmer || null;
    writeFarmer?.(nextFarmer);
    setFarmer?.(nextFarmer);
    return nextFarmer;
  } catch (err) {
    if (err?.status === 401) {
      writeFarmer?.(null);
      setFarmer?.(null);
    }
    // Keep last known farmer cache on network errors or 5xx
    return null;
  } finally {
    setLoading?.(false);
  }
}
