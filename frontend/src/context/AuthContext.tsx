import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { User } from '../types';
import { authApi } from '../api';
import { clearApiCache } from '../api/cache';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (data: any) => Promise<any>;
  registerCustomer: (data: any) => Promise<any>;
  registerRetailer: (data: any) => Promise<any>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setAuthSession: (authData: any) => User;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function isTokenExpired(jwt: string): boolean {
  try {
    const parts = jwt.split('.');
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64)) as { exp?: number };
    if (typeof payload.exp !== 'number') return false;
    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

function clearChatSessionStorage(): void {
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith('warrantrack_chat_')) {
        toRemove.push(key);
      }
    }
    toRemove.forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Ignore storage errors
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? (JSON.parse(saved) as User) : null;
    } catch {
      localStorage.removeItem('user');
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const clearSessionState = useCallback(() => {
    clearApiCache();
    clearChatSessionStorage();
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }, []);

  const logout = useCallback(() => {
    clearSessionState();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('warrantrack:unauthorized'));
    }
  }, [clearSessionState]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSessionState();
    };
    window.addEventListener('warrantrack:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('warrantrack:unauthorized', handleUnauthorized);
  }, [clearSessionState]);

  useEffect(() => {
    let active = true;
    const initAuth = async () => {
      if (token) {
        if (isTokenExpired(token)) {
          clearSessionState();
          if (active) setIsLoading(false);
          return;
        }
        try {
          const me = await authApi.getMe();
          if (active) {
            setUser(me);
            localStorage.setItem('user', JSON.stringify(me));
          }
        } catch (err: unknown) {
          const status = (err as { response?: { status?: number } })?.response?.status;
          if (status === 401 || status === 403) {
            clearSessionState();
          }
        }
      }
      if (active) setIsLoading(false);
    };
    initAuth();
    return () => {
      active = false;
    };
  }, [token, clearSessionState]);

  const setAuthSession = useCallback((authData: any): User => {
    clearApiCache();
    setToken(authData.token);
    localStorage.setItem('token', authData.token);
    const userInfo: User = {
      id: authData.userId,
      name: authData.name,
      email: authData.email,
      profilePictureUrl: authData.profilePictureUrl,
      role: authData.role,
      emailVerified: authData.emailVerified,
      accountStatus: authData.accountStatus || 'ACTIVE',
      statusReason: authData.statusReason,
      retailerId: authData.retailerId,
      retailerApprovalStatus: authData.retailerApprovalStatus,
    };
    setUser(userInfo);
    localStorage.setItem('user', JSON.stringify(userInfo));
    return userInfo;
  }, []);

  const login = useCallback(async (data: any) => {
    const res = await authApi.login(data);
    return setAuthSession(res.data);
  }, [setAuthSession]);

  const registerCustomer = useCallback(async (data: any) => {
    const res = await authApi.registerCustomer(data);
    if (res.data?.token) {
      setAuthSession(res.data);
    }
    return res;
  }, [setAuthSession]);

  const registerRetailer = useCallback(async (data: any) => {
    const res = await authApi.registerRetailer(data);
    if (res.data?.token) {
      setAuthSession(res.data);
    }
    return res;
  }, [setAuthSession]);

  const refreshUser = useCallback(async () => {
    try {
      const me = await authApi.getMe();
      setUser(me);
      localStorage.setItem('user', JSON.stringify(me));
    } catch (err) {
      console.error('Failed to refresh user', err);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isLoading,
      login,
      registerCustomer,
      registerRetailer,
      logout,
      refreshUser,
      setAuthSession,
    }),
    [user, token, isLoading, login, registerCustomer, registerRetailer, logout, refreshUser, setAuthSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
