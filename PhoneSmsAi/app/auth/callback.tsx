import React, { useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function AuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams();

  useEffect(() => {
    // Process the OAuth callback
    const handleOAuthCallback = async () => {
      try {
        // Get the URL hash and query parameters
        // These parameters are automatically handled by Supabase's auth system
        // This page mostly serves as a redirect handler
        
        // Wait briefly to ensure Supabase auth state is updated
        setTimeout(() => {
          // Redirect back to the app
          router.replace('/(app)/dashboard');
        }, 1000);
      } catch (error) {
        console.error('OAuth error:', error);
        // On failure, redirect to login
        router.replace('/(auth)/login');
      }
    };

    handleOAuthCallback();
  }, [router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#8F0B0B" />
      <Text style={styles.text}>Completing sign-in...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  text: {
    marginTop: 16,
    fontSize: 18,
    color: '#333',
  },
}); 