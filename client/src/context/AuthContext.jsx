import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  getStoredFarmer,
  refreshSessionProfile,
  setStoredFarmer,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [farmer, setFarmer] = useState(() => getStoredFarmer());
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(
    () => refreshSessionProfile({ setFarmer, setLoading }),
    []
  );

  const clearLocalSession = useCallback(() => {
    setStoredFarmer(null);
    setFarmer(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors during logout; local state is still cleared below
    } finally {
      clearLocalSession();
    }
  }, [clearLocalSession]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const handleAuthExpired = () => {
      clearLocalSession();
    };
    const handleOnline = () => {
      refreshProfile();
    };

    window.addEventListener('auth:expired', handleAuthExpired);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('auth:expired', handleAuthExpired);
      window.removeEventListener('online', handleOnline);
    };
  }, [clearLocalSession, refreshProfile]);

  const login = async (phone, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, password }),
    });
    setStoredFarmer(data.farmer);
    setFarmer(data.farmer);
    return data.farmer;
  };

  const register = async (payload) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredFarmer(data.farmer);
    setFarmer(data.farmer);
    return data.farmer;
  };

  const updateProfile = async (payload) => {
    const data = await apiRequest('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    setStoredFarmer(data.farmer);
    setFarmer(data.farmer);
    return data.farmer;
  };

  return (
    <AuthContext.Provider
      value={{
        farmer,
        loading,
        isAuthenticated: Boolean(farmer),
        login,
        register,
        logout,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
