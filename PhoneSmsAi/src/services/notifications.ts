import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from '../../lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// Key for storing the push token locally
const PUSH_TOKEN_KEY = 'push_token';

/**
 * Register for push notifications and store the token in Supabase
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  let token: string | null = null;
  
  // Check if we already have a token stored
  const storedToken = await AsyncStorage.getItem(PUSH_TOKEN_KEY);
  
  if (Device.isDevice) {
    // Check if we have permission
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    // If we don't have permission, ask for it
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    // If we still don't have permission, return null
    if (finalStatus !== 'granted') {
      console.log('Failed to get push token for push notification!');
      return null;
    }
    
    try {
      // Get the token
      token = (await Notifications.getExpoPushTokenAsync({
        projectId: Constants.expoConfig?.extra?.eas?.projectId || process.env.EXPO_PUBLIC_PROJECT_ID,
      })).data;
      
      console.log('Push token:', token);
      
      // If we already have a stored token and it's the same, no need to update
      if (storedToken === token) {
        console.log('Token already stored, skipping update');
        return token;
      }
      
      // Store the token locally
      await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);
      
      // Get current user for RLS policy compliance
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        console.log('No authenticated user, skipping push token storage');
        return token; // Still return the token for local use
      }
      
      // Store the token in Supabase with user_id for RLS compliance
      const { error } = await supabase.from('push_tokens').upsert({
        user_id: user.id, // Add user_id to satisfy RLS policy
        token,
        device_id: Device.deviceName || 'unknown',
        device_name: Device.modelName || 'unknown',
        platform: Platform.OS,
        active: true,
      }, {
        onConflict: 'token',
        ignoreDuplicates: false
      });
      
      if (error) {
        console.error('Error storing push token:', error);
      } else {
        console.log('Push token successfully stored in database');
      }
    } catch (error) {
      console.error('Error getting push token:', error);
    }
  } else {
    console.log('Must use physical device for push notifications');
  }

  return token;
}

/**
 * Deactivate a push token
 */
export async function deactivatePushToken(token: string): Promise<void> {
  try {
    // Update the token in Supabase
    const { error } = await supabase
      .from('push_tokens')
      .update({ active: false })
      .eq('token', token);
    
    if (error) {
      console.error('Error deactivating push token:', error);
    }
    
    // Remove the token from local storage
    await AsyncStorage.removeItem(PUSH_TOKEN_KEY);
  } catch (error) {
    console.error('Error deactivating push token:', error);
  }
}

/**
 * Set up notification handlers for the app
 */
export function setupNotificationHandlers() {
  // Handle notifications when app is in foreground
  const foregroundSubscription = Notifications.addNotificationReceivedListener(notification => {
    console.log('Notification received in foreground:', notification);
  });
  
  // Handle notification when user taps on it
  const responseSubscription = Notifications.addNotificationResponseReceivedListener(response => {
    console.log('Notification response received:', response);
    
    // Extract data from the notification
    const data = response.notification.request.content.data;
    
    // Handle navigation based on notification data
    // This is handled in _layout.tsx
  });
  
  // Return cleanup function
  return () => {
    Notifications.removeNotificationSubscription(foregroundSubscription);
    Notifications.removeNotificationSubscription(responseSubscription);
  };
} 