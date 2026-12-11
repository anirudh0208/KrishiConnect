import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  getStoredFarmer,
  getStoredToken,
  refreshSessionProfile,
  setStoredFarmer,
  setStoredToken,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [farmer, setFarmer] = useState(() => (getStoredToken() ? getStoredFarmer() : null));
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  const refreshProfile = useCallback(
    () => refreshSessionProfile({ setFarmer, setLoading }),
    []
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setStoredFarmer(null);
    setFarmer(null);
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const handleAuthExpired = () => {
      logout();
    };
    const handleOnline = () => {
      if (getStoredToken()) {
        refreshProfile();
      }
    };

    window.addEventListener('auth:expired', handleAuthExpired);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('auth:expired', handleAuthExpired);
      window.removeEventListener('online', handleOnline);
    };
  }, [logout, refreshProfile]);

  const login = async (phone, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, password }),
    });
    setStoredToken(data.token);
    setStoredFarmer(data.farmer);
    setFarmer(data.farmer);
    return data.farmer;
  };

  const register = async (payload) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(data.token);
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
