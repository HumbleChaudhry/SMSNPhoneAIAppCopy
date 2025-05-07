import { Stack, router } from 'expo-router';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCompanyStore } from '../../src/stores/CompanyStore';
import { Text } from 'react-native-paper';
import { MessageSquareText } from 'lucide-react-native';

export default function AuthLayout() {
  const { user, loading } = useAuth();
  const initialCheckRef = useRef(false);
  const [checkingCompany, setCheckingCompany] = useState(false);
  const navigationExecutedRef = useRef(false);

  // On mount, check if user has a stored company and redirect if needed
  useEffect(() => {
    // Only check once per mount and only if user is authenticated
    if (initialCheckRef.current || !user || loading) return;
    initialCheckRef.current = true;
    
    async function checkCompanyAndRedirect() {
      setCheckingCompany(true);
      try {
        // Check if we have a stored company and haven't already navigated
        const companyData = await AsyncStorage.getItem('SELECTED_COMPANY');
        
        if (companyData && !navigationExecutedRef.current) {
          // Prevent duplicate navigation
          navigationExecutedRef.current = true;
          
          // We have a company, just load it but don't navigate
          // This prevents the slide effect when the app is already navigating to dashboard
          const parsedCompany = JSON.parse(companyData);
          console.log('*** AUTH LAYOUT: Found stored company, loading it silently:', parsedCompany.name);
          
          // Set company in store without navigation
          await useCompanyStore.getState().setCompany(parsedCompany);
        }
      } catch (error) {
        console.error('Error checking company in auth layout:', error);
      } finally {
        setCheckingCompany(false);
      }
    }
    
    checkCompanyAndRedirect();
  }, [user, loading]);

  // If loading or checking company, show the ClientComm logo loading screen
  if (loading || checkingCompany) {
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

  // Otherwise, show the auth screens
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Welcome' }} />
      <Stack.Screen name="login" options={{ title: 'Login' }} />
      <Stack.Screen name="register" options={{ title: 'Register' }} />
      <Stack.Screen
        name="reset-password/index"
        options={{ title: 'Reset Password' }}
      />
      <Stack.Screen
        name="company/register"
        options={{ title: 'Register Company' }}
      />
      <Stack.Screen
        name="company/select"
        options={{ title: 'Select Company' }}
      />
      <Stack.Screen
        name="onboarding"
        options={{ title: 'Onboarding', headerShown: false }}
      />
      <Stack.Screen name="sign-in" options={{ title: 'Sign In' }} />
    </Stack>
  );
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
  }
});
