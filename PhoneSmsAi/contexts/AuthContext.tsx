import React, { createContext, useContext, useEffect, useState } from 'react';
import { router, useSegments, useRootNavigationState } from 'expo-router';
import { supabase } from '../lib/supabase';
import { Session, User, Provider, OAuthResponse } from '@supabase/supabase-js';
import { ActivityIndicator, View, Platform, Text, StyleSheet } from 'react-native';
import { useCompanyStore } from '../src/stores/CompanyStore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MessageSquareText } from 'lucide-react-native';

// Define OAuthProvider type
type OAuthProvider = Provider;

// Key for storing active company info
const ACTIVE_COMPANY_KEY = 'clientcomm.active_company';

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
  const setCompany = useCompanyStore((state) => state.setCompany);
  const lastPathRef = React.useRef('');
  const isNavigatingRef = React.useRef(false);
  const [isCheckingStorage, setIsCheckingStorage] = useState(true);

  // Load saved company on mount
  useEffect(() => {
    const loadCompany = async () => {
      try {
        if (user && !company) {
          const savedCompanyData = await AsyncStorage.getItem(ACTIVE_COMPANY_KEY);
          if (savedCompanyData) {
            const savedCompany = JSON.parse(savedCompanyData);
            setCompany(savedCompany);
          }
        }
      } catch (error) {
        console.error('Error loading saved company:', error);
      } finally {
        setIsCheckingStorage(false);
      }
    };

    loadCompany();
  }, [user, company]);

  useEffect(() => {
    // Wait for navigation to be ready and storage check to complete
    if (!navigationState?.key || isCheckingStorage) return;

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
        const isOnboarding = currentPath === '(auth)';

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

        // Main routing logic
        if (!user && !isAuthPath) {
          // No user, redirect to auth flow
          targetPath = '/(auth)';
        } else if (user && !company && !isCompanyPath) {
          // User but no company, go to company select
          targetPath = '/(auth)/company/select';
        } else if (user && company && (isAuthPath || isOnboarding) && !isCompanyPath) {
          // User and company, but on auth pages or onboarding - go to app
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
  }, [navigationState?.key, user?.id, company?.id, isCheckingStorage]);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize auth state from persistent storage
  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        // Get current session from Supabase
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Error getting session:', error.message);
        }
        
        if (mounted) {
          if (session) {
            console.log('Found existing session');
            setSession(session);
            setUser(session.user);
          } else {
            console.log('No existing session found');
            setSession(null);
            setUser(null);
          }
        }
      } catch (error) {
        console.error('Session initialization error:', error);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initializeAuth();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      console.log('Auth state changed:', event);
      
      if (mounted) {
        if (newSession) {
          setSession(newSession);
          setUser(newSession.user);
          
          // Store the company when signing in
          if (event === 'SIGNED_IN') {
            const { setCompany } = useCompanyStore.getState();
            const company = useCompanyStore.getState().company;
            
            if (company) {
              try {
                await AsyncStorage.setItem(ACTIVE_COMPANY_KEY, JSON.stringify(company));
              } catch (error) {
                console.error('Error saving company to storage:', error);
              }
            }
          }
        } else if (event === 'SIGNED_OUT') {
          setSession(null);
          setUser(null);
          
          // Clear stored company on sign out
          try {
            await AsyncStorage.removeItem(ACTIVE_COMPANY_KEY);
          } catch (error) {
            console.error('Error removing company from storage:', error);
          }
        }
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
      // Normalize email to ensure consistency
      const normalizedEmail = email.trim().toLowerCase();
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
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

      // Update user and session state
      if (data?.user) {
        setUser(data.user);
      }
      if (data?.session) {
        setSession(data.session);
      }

      return { 
        error: undefined,
        user: data?.user || undefined,
        session: data?.session || undefined
      };
    } catch (error) {
      console.error('Sign in process error:', error);
      const errorMessage = 
        error instanceof Error ? error.message : 'An unexpected error occurred during sign in';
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
      // Normalize email to ensure consistency
      const normalizedEmail = email.trim().toLowerCase();
      
      console.log('Signing up with email:', normalizedEmail);
      const { data, error } = await supabase.auth.signUp({ 
        email: normalizedEmail, 
        password 
      });
      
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
      // Store reference to detect if we need to clear local storage
      const wasSignedIn = !!user;
      
      // Clear company state from the store first
      const { setCompany } = useCompanyStore.getState();
      await setCompany(null);
      
      // Clear saved company from persistent storage
      if (wasSignedIn) {
        try {
          await AsyncStorage.removeItem(ACTIVE_COMPANY_KEY);
        } catch (error) {
          console.error('Error removing company from storage:', error);
        }
      }
      
      // Sign out from Supabase
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Error signing out:', error.message);
      }
      
      // Clear user and session state
      setUser(null);
      setSession(null);
      
      // Navigate to auth welcome screen
      router.replace('/(auth)');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  // Display loading indicator while initializing
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        {/* ClientComm Logo */}
        <View style={styles.logoContainer}>
          <MessageSquareText color="#8F0B0B" size={60} />
          <Text style={styles.logoText}>
            Client<Text style={styles.commText}>Comm</Text>
          </Text>
        </View>
      </View>
    );
  }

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

  return (
    <AuthContext.Provider value={value}>
      <ProtectedRouteManager>
        {children}
      </ProtectedRouteManager>
    </AuthContext.Provider>
  );
}

// Separate component to handle protected routes
function ProtectedRouteManager({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  useProtectedRoute(user);
  return <>{children}</>;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  logoText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 12,
  },
  commText: {
    color: '#8F0B0B',
    fontWeight: 'bold',
  },
  loader: {
    marginTop: 20,
  },
});
