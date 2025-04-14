import React, { createContext, useContext, useEffect, useState } from 'react';
import { router, useSegments, useRootNavigationState } from 'expo-router';
import { supabase } from '../lib/supabase';
import { Session, User, Provider, OAuthResponse } from '@supabase/supabase-js';
import { ActivityIndicator, View, Platform } from 'react-native';
import { useCompanyStore } from '../src/stores/CompanyStore';

// Define OAuthProvider type
type OAuthProvider = Provider;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signUp: (email: string, password: string) => Promise<SignInResult>;
  signOut: () => Promise<void>;
  signInWithGoogle: (accessToken: string) => Promise<SignInResult>;
  signInWithOAuth: (provider: OAuthProvider) => Promise<{
    url?: string;
    error?: { message: string };
  }>;
  enroll2FA: (phoneNumber: string) => Promise<TwoFactorResult>;
  verify2FA: (phone: string, token: string) => Promise<TwoFactorResult>;
}

export const AuthContext = createContext<AuthContextType>(
  {} as AuthContextType
);

interface SignInResult {
  error?: { message: string };
  user?: User;
  session?: Session;
}

interface TwoFactorResult {
  success: boolean;
  error?: {
    message: string;
  };
}

// This hook can be used to access the user info.
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// This hook will protect the route access based on user authentication.
function useProtectedRoute(user: User | null) {
  const segments = useSegments();
  const navigationState = useRootNavigationState();
  const company = useCompanyStore((state) => state.company);
  const lastPathRef = React.useRef('');
  const isNavigatingRef = React.useRef(false);

  useEffect(() => {
    // Wait for navigation to be ready
    if (!navigationState?.key) return;

    // Prevent concurrent navigation
    if (isNavigatingRef.current) return;

    const currentPath = segments.join('/');

    // Don't re-navigate to the same path
    if (currentPath === lastPathRef.current) return;

    const navigate = async () => {
      try {
        isNavigatingRef.current = true;

        const isAuthPath = currentPath.startsWith('(auth)');
        const isCompanyPath = currentPath.includes('company');
        const isCompanySelect = currentPath === '(auth)/company/select';

        // Determine target path
        let targetPath = currentPath;

        console.log('Navigation Debug:', {
          currentPath,
          isAuthPath,
          isCompanyPath,
          isCompanySelect,
          hasUser: !!user,
          hasCompany: !!company
        });

        if (!user && !isAuthPath) {
          targetPath = '/(auth)/login';
        } else if (user && !company && !isCompanyPath) {
          targetPath = '/(auth)/company/select';
        } else if (user && company && isAuthPath && !isCompanyPath) {
          targetPath = '/(app)/dashboard';
        }

        console.log('Target path:', targetPath);

        // Only navigate if path needs to change
        if (targetPath !== currentPath) {
          console.log('Navigating to:', targetPath);
          lastPathRef.current = targetPath;
          await router.replace(targetPath);
        } else {
          lastPathRef.current = currentPath;
        }
      } finally {
        isNavigatingRef.current = false;
      }
    };

    navigate();
  }, [navigationState?.key, user?.id, company?.id]);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  // Only fetch session once on mount
  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (mounted) {
          setSession(session);
          setUser(session?.user ?? null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setSession(session);
        setUser(session?.user ?? null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Auth methods without navigation
  const signIn = async (email: string, password: string): Promise<SignInResult> => {
    console.log('Starting sign in process...');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      console.log('Sign in response:', {
        hasData: !!data,
        hasSession: !!data?.session,
        error: error?.message,
      });

      if (error) {
        console.error('Sign in error:', error.message);
        return { error: { message: error.message } };
      }

      // Verify we have a session
      if (!data?.session) {
        console.error('No session created');
        return { error: { message: 'No session created' } };
      }

      console.log('Setting user state...');
      // Set the user state
      setUser(data.session.user);
      setSession(data.session);

      console.log('Sign in successful');
      return { 
        error: undefined,
        user: data.session.user,
        session: data.session
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to sign in';
      console.error('Sign in exception:', errorMessage);
      return { error: { message: errorMessage } };
    }
  };

  const signInWithGoogle = async (accessToken: string): Promise<SignInResult> => {
    try {
      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: accessToken,
      });

      if (error) {
        console.error('Google sign in error:', error.message);
        return { error: { message: error.message } };
      }

      if (!data?.session) {
        return { error: { message: 'No session created from Google sign in' } };
      }

      // Set the user state
      setUser(data.session.user);
      setSession(data.session);

      return { 
        error: undefined,
        user: data.session.user,
        session: data.session
      };
    } catch (error) {
      const errorMessage = 
        error instanceof Error ? error.message : 'Failed to sign in with Google';
      return { error: { message: errorMessage } };
    }
  };

  // OAuth sign-in method optimized for mobile platforms
  const signInWithOAuth = async (provider: OAuthProvider): Promise<{
    url?: string;
    error?: { message: string };
  }> => {
    try {
      // Use different redirect URLs for web vs mobile
      const redirectUrl = Platform.OS === 'web' 
        ? `${window.location.origin}/auth/callback`
        : 'clientcomm://auth/callback';
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: redirectUrl,
          skipBrowserRedirect: true, // Skip automatic redirect for all platforms
        },
      });

      if (error) {
        return { error: { message: error.message } };
      }

      return { url: data.url };
    } catch (error) {
      console.error('OAuth sign-in error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to sign in with OAuth';
      return { error: { message: errorMessage } };
    }
  };

  const enroll2FA = async (phoneNumber: string): Promise<TwoFactorResult> => {
    try {
      const { error } = await supabase.auth.updateUser({
        phone: phoneNumber
      });

      if (error) {
        return { 
          success: false,
          error: { message: error.message }
        };
      }

      return { success: true };
    } catch (error) {
      const errorMessage = 
        error instanceof Error ? error.message : 'Failed to enroll in 2FA';
      return { 
        success: false,
        error: { message: errorMessage }
      };
    }
  };

  const verify2FA = async (phone: string, token: string): Promise<TwoFactorResult> => {
    try {
      const { error } = await supabase.auth.verifyOtp({
        phone,
        token,
        type: 'sms'
      });

      if (error) {
        return { 
          success: false,
          error: { message: error.message }
        };
      }

      return { success: true };
    } catch (error) {
      const errorMessage = 
        error instanceof Error ? error.message : 'Failed to verify 2FA code';
      return { 
        success: false,
        error: { message: errorMessage }
      };
    }
  };

  const signUp = async (email: string, password: string): Promise<SignInResult> => {
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      
      if (error) {
        return { error: { message: error.message } };
      }
      
      return { 
        error: undefined,
        user: data.user || undefined,
        session: data.session || undefined
      };
    } catch (error) {
      const errorMessage = 
        error instanceof Error ? error.message : 'Failed to sign up';
      return { error: { message: errorMessage } };
    }
  };

  const signOut = async (): Promise<void> => {
    try {
      // Clear company state from the store first
      const { setCompany } = useCompanyStore.getState();
      await setCompany(null);
      
      // Sign out from Supabase
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Error signing out:', error.message);
      }
      
      // Clear user and session state
      setUser(null);
      setSession(null);
      
      // Navigate to auth welcome screen instead of login
      router.replace('/(auth)');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const value = {
    user,
    session,
    loading,
    signIn,
    signUp,
    signOut,
    signInWithGoogle,
    signInWithOAuth,
    enroll2FA,
    verify2FA
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
