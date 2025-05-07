import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function AuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('Completing sign-in...');

  useEffect(() => {
    // Process the OAuth callback
    const handleOAuthCallback = async () => {
      try {
        // Check if this is a password recovery redirect
        const recoveryType = params.type === 'recovery';
        
        if (recoveryType) {
          setStatus('Preparing password reset...');
          // Navigate to password reset screen
          setTimeout(() => {
            router.replace('/(auth)/reset-password');
          }, 1000);
          return;
        }
        
        // Regular OAuth flow
        setStatus('Checking authentication...');
        
        // First check if session exists
        const { data, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error('Session error:', sessionError);
          throw new Error('Could not verify your authentication');
        }
        
        if (data?.session) {
          // Session found immediately - redirect to dashboard
          console.log('Session found, redirecting to dashboard');
          setStatus('Sign-in successful! Redirecting...');
          
          setTimeout(() => {
            // router.replace('/(app)/dashboard');
          }, 1000);
        } else {
          // No session yet - wait and retry
          setStatus('Finalizing your account...');
          
          // Use a short timeout to check again
          setTimeout(async () => {
            try {
              const { data: refreshData, error: refreshError } = await supabase.auth.getSession();
              
              if (refreshError) {
                throw new Error('Authentication session expired');
              }
              
              if (refreshData?.session) {
                setStatus('Sign-in successful! Redirecting...');
                setTimeout(() => {
                  router.replace('/(app)/dashboard');
                }, 1000);
              } else {
                // Still no session
                throw new Error('Unable to complete sign-in');
              }
            } catch (retryError) {
              console.error('Retry error:', retryError);
              setError(retryError instanceof Error ? retryError.message : 'Authentication failed');
              setStatus('Redirecting to login...');
              
              setTimeout(() => {
                router.replace('/(auth)/login');
              }, 2000);
            }
          }, 2000);
        }
      } catch (error) {
        console.error('OAuth callback error:', error);
        setError(error instanceof Error ? error.message : 'Authentication failed');
        setStatus('Redirecting to login...');
        
        setTimeout(() => {
          router.replace('/(auth)/login');
        }, 2000);
      }
    };

    handleOAuthCallback();
  }, [router, params]);

  return (
    <View style={styles.container}>
      {error ? (
        <View style={styles.messageContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.text}>{status}</Text>
        </View>
      ) : (
        <View style={styles.messageContainer}>
          <ActivityIndicator size="large" color="#8F0B0B" />
          <Text style={styles.text}>{status}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
  },
  messageContainer: {
    alignItems: 'center',
    maxWidth: 300,
  },
  text: {
    marginTop: 16,
    fontSize: 18,
    color: '#333',
    textAlign: 'center',
  },
  errorText: {
    marginTop: 16,
    fontSize: 18,
    color: '#8F0B0B',
    textAlign: 'center',
    marginBottom: 8,
  },
}); 