import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { briefReadyApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('briefready_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const me = await briefReadyApi.getMe();
      setUser(me);
      return me;
    } catch {
      localStorage.removeItem('briefready_token');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const res = await briefReadyApi.login(credentials);
    if (res.token) {
      localStorage.setItem('briefready_token', res.token);
    }
    setUser(res.user);
    return res.user;
  };

  const register = async (payload) => {
    const res = await briefReadyApi.register(payload);
    if (res.token) {
      localStorage.setItem('briefready_token', res.token);
    }
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    try {
      await briefReadyApi.logout();
    } catch {
      // Ignore network errors during logout
    } finally {
      localStorage.removeItem('briefready_token');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
