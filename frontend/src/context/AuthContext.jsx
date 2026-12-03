import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { authApi, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function refreshProfile() {
    const response = await authApi.getProfile();
    setUser(response.data.user);
    return response.data.user;
  }

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          if (data?.session?.access_token) {
            setStoredToken(data.session.access_token);
            const response = await authApi.getProfile();
            if (active) setUser(response.data.user);
            return;
          }
        }

        const token = getStoredToken();
        if (!token) return;
        const response = await authApi.getProfile();
        if (active) setUser(response.data.user);
      } catch {
        setStoredToken(null);
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();

    let subscription;
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.access_token) {
          setStoredToken(session.access_token);
        } else {
          setStoredToken(null);
          setUser(null);
        }
      });
      subscription = data.subscription;
    }

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  async function login(credentials) {
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: credentials.email.trim().toLowerCase(),
        password: credentials.password,
      });
      if (error || !data?.session) {
        throw new Error(error?.message || 'Invalid email or password.');
      }
      setStoredToken(data.session.access_token);
      return refreshProfile();
    }

    const response = await authApi.login(credentials);
    setStoredToken(response.data.token);
    setUser(response.data.user);
    return response.data.user;
  }

  async function register(details) {
    const response = await authApi.register(details);
    setStoredToken(response.data.token);
    if (supabase && details.email && details.password) {
      await supabase.auth.signInWithPassword({
        email: details.email.trim().toLowerCase(),
        password: details.password,
      });
    }
    setUser(response.data.user);
    return response.data.user;
  }

  async function logout() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setStoredToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshProfile }}>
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