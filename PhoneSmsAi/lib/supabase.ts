import { createClient } from '@supabase/supabase-js';

// Only import React Native dependencies if we're in React Native
const isReactNative = typeof navigator !== 'undefined' && navigator.product === 'ReactNative';

let storage = undefined;

if (isReactNative) {
  // Dynamically import React Native dependencies
  require('react-native-url-polyfill/auto');
  const { Platform } = require('react-native');
  const SecureStore = require('expo-secure-store');

  storage = Platform.OS === 'web' ? localStorage : {
    getItem: async (key: string) => {
      try {
        return await SecureStore.getItemAsync(key);
      } catch (error) {
        console.warn('SecureStore getItem error:', error);
        return null;
      }
    },
    setItem: async (key: string, value: string) => {
      try {
        if (value.length > 2000) {
          await SecureStore.setItemAsync(key, value.substring(0, 2000));
        } else {
          await SecureStore.setItemAsync(key, value);
        }
      } catch (error) {
        console.warn('SecureStore setItem error:', error);
      }
    },
    removeItem: async (key: string) => {
      try {
        await SecureStore.deleteItemAsync(key);
      } catch (error) {
        console.warn('SecureStore removeItem error:', error);
      }
    },
  };
}

// Create client with appropriate credentials based on environment
export const supabase = createClient(
  isReactNative 
    ? process.env.EXPO_PUBLIC_SUPABASE_URL!
    : process.env.SUPABASE_URL!,
  isReactNative
    ? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!
    : process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: storage ? {
      storage,
      autoRefreshToken: true,
      persistSession: false,
      detectSessionInUrl: false,
    } : undefined
  }
);

// NOTE: Make sure to enable Google authentication in the Supabase dashboard:
// 1. Go to Authentication > Providers
// 2. Toggle on Google provider
// 3. Enter your Google OAuth Client ID and Secret
