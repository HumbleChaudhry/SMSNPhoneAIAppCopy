import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

// Create a single supabase client for interacting with your database
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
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
