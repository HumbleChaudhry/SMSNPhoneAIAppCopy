import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

// Create a single supabase client for interacting with your database
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

// Get the deep link URL for auth
const getAuthURL = () => {
  // Use clientcomm.app for web and deep links for mobile
  if (Platform.OS === 'web') {
    return 'https://clientcomm.app/auth/callback';
  }
  return Linking.createURL('auth/callback');
};

// Create Supabase client with auth configuration
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
    debug: __DEV__, // Enable debug logs in development
  },
});

// Set default auth options
supabase.auth.setSession({
  access_token: null,
  refresh_token: null,
});

// Add access to service role client (for admin operations) if needed
export const getServiceClient = async () => {
  const { data } = await supabase.functions.invoke('get-service-client');
  if (!data) {
    throw new Error('Could not get service client');
  }
  return createClient(supabaseUrl, data.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};

/**
 * Utility function to standardize error handling for Supabase operations
 */
export const handleSupabaseError = (error: any, operation: string): never => {
  console.error(`Supabase ${operation} error:`, error);
  
  // Add any specific error handling logic here
  
  throw new Error(`Error during ${operation}: ${error.message || error}`);
};

export default supabase;
