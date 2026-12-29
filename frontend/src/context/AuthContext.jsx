import React, { createContext, useContext, useState, useEffect } from 'react';
import { getCurrentSession, onAuthStateChange, signOutAdmin, verifyAdminUser } from '../lib/supabaseClient';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);

  const applyVerifiedSession = async (nextSession) => {
    if (!nextSession?.user) {
      setUser(null);
      setSession(null);
      setIsLoggedIn(false);
      return;
    }

    const isAdmin = await verifyAdminUser(nextSession.user);
    if (!isAdmin) {
      console.warn('[AuthContext] Non-admin session detected — signing out.');
      await signOutAdmin().catch(() => {});
      setUser(null);
      setSession(null);
      setIsLoggedIn(false);
      return;
    }

    setUser({
      id: nextSession.user.id,
      email: nextSession.user.email,
      name: nextSession.user.user_metadata?.name || nextSession.user.email.split('@')[0],
    });
    setSession(nextSession);
    setIsLoggedIn(true);
  };

  // Check for existing session on mount
  useEffect(() => {
    checkSession();

    // Listen for auth state changes
    const { data: authListener } = onAuthStateChange(async (event, nextSession) => {
      console.log('Auth state changed:', event);
      await applyVerifiedSession(nextSession);
      setLoading(false);
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const checkSession = async () => {
    try {
      const { session: currentSession } = await getCurrentSession();
      await applyVerifiedSession(currentSession);
    } catch (error) {
      console.error('Session check error:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = (userData) => {
    setUser(userData);
    setSession(userData.session);
    setIsLoggedIn(true);
  };

  const logout = async () => {
    try {
      await signOutAdmin();
      setUser(null);
      setSession(null);
      setIsLoggedIn(false);
    } catch (error) {
      console.error('Logout error:', error);
      // Force logout even if API call fails
      setUser(null);
      setSession(null);
      setIsLoggedIn(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoggedIn, loading, session, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
