import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, setAuthToken } from '../lib/api';
import type { StudentProfile, ThemeMode } from '../types/skillorbit';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
  college?: string;
  branch?: string;
  semester?: number;
  graduation_year?: number;
  career_goal?: string;
}

interface AppContextValue {
  profile: StudentProfile | null;
  isAuthenticated: boolean;
  theme: ThemeMode;
  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;
  login: (email: string, password: string) => Promise<StudentProfile>;
  register: (payload: RegisterPayload) => Promise<StudentProfile>;
  logout: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  setProfileState: (profile: StudentProfile) => void;
  toggleTheme: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  getDraft: <T>(key: string) => T | undefined;
  setDraft: <T>(key: string, value: T) => void;
  clearDraft: (key: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [drafts, setDrafts] = useState<Record<string, unknown>>({});

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const getDraft = useCallback(
    <T,>(key: string): T | undefined => {
      return drafts[key] as T | undefined;
    },
    [drafts]
  );

  const setDraft = useCallback(<T,>(key: string, value: T) => {
    setDrafts((prev) => ({ ...prev, [key]: value }));
  }, []);

  const clearDraft = useCallback((key: string) => {
    setDrafts((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiFetch<{ token: string; profile: StudentProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(res.token);
    setProfile(res.profile);
    if (res.profile.theme_preference === 'light' || res.profile.theme_preference === 'dark') {
      setTheme(res.profile.theme_preference);
    }
    return res.profile;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const res = await apiFetch<{ token: string; profile: StudentProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    setProfile(res.profile);
    setTheme(res.profile.theme_preference || 'dark');
    return res.profile;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    setAuthToken(null);
    setProfile(null);
    setDrafts({});
  }, []);

  const deleteAccount = useCallback(async (password: string) => {
    await apiFetch('/api/account', {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    });
    setAuthToken(null);
    setProfile(null);
    setDrafts({});
  }, []);

  const refreshProfile = useCallback(async () => {
    const res = await apiFetch<{ profile: StudentProfile }>('/api/profile');
    setProfile(res.profile);
    if (res.profile.theme_preference === 'light' || res.profile.theme_preference === 'dark') {
      setTheme(res.profile.theme_preference);
    }
  }, []);

  const setThemeMode = useCallback(
    async (nextTheme: ThemeMode) => {
      setTheme(nextTheme);
      if (profile) {
        try {
          const res = await apiFetch<{ profile: StudentProfile }>('/api/profile', {
            method: 'PATCH',
            body: JSON.stringify({ theme_preference: nextTheme }),
          });
          setProfile(res.profile);
        } catch {
          // keep local visual switch even if request fails
        }
      }
    },
    [profile]
  );

  const toggleTheme = useCallback(async () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    await setThemeMode(next);
  }, [theme, setThemeMode]);

  return (
    <AppContext.Provider
      value={{
        profile,
        isAuthenticated: Boolean(profile),
        theme,
        toasts,
        addToast,
        dismissToast,
        login,
        register,
        logout,
        deleteAccount,
        refreshProfile,
        setProfileState: setProfile,
        toggleTheme,
        setThemeMode,
        getDraft,
        setDraft,
        clearDraft,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
