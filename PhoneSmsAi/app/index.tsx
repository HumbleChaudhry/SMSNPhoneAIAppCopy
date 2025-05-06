import { router } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { useCompanyStore } from '../src/stores/CompanyStore';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { useEffect, useState, useRef } from 'react';
import { Text } from 'react-native-paper';
import { MessageSquareText } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Index() {
  const { user, loading: authLoading } = useAuth();
  const [initializing, setInitializing] = useState(true);
  const navigationExecuted = useRef(false);

  // Completely bypass React navigation components and use direct router.replace
  // to avoid any potential flashing or intermediate renders
  useEffect(() => {
    async function initializeAndNavigate() {
      // Only run this once
      if (navigationExecuted.current) return;
      navigationExecuted.current = true;

      try {
        // Wait for auth to be ready
        if (authLoading) return;

        // If no user, redirect to auth
        if (!user) {
          console.log('No user, navigating to auth screen');
          router.replace('/(auth)');
          return;
        }

        console.log('User authenticated, checking for saved company...');
        
        // Try to load company directly from AsyncStorage
        const companyData = await AsyncStorage.getItem('SELECTED_COMPANY');
        
        if (companyData) {
          // We found a company in storage
          const parsedCompany = JSON.parse(companyData);
          console.log('Found saved company:', parsedCompany.name);
          
          // Set it in the store in the background
          useCompanyStore.getState().setCompany(parsedCompany).catch(err => {
            console.error('Error setting company in store:', err);
          });
          
          // Go straight to dashboard
          console.log('Navigating directly to dashboard');
          router.replace('/(app)/dashboard');
        } else {
          // No company found, go to company select
          console.log('No saved company, navigating to company select');
          router.replace('/(auth)/company/select');
        }
      } catch (error) {
        console.error('Error during navigation:', error);
        // In case of error, go to company select as fallback
        if (user) {
          router.replace('/(auth)/company/select');
        } else {
          router.replace('/(auth)');
        }
      } finally {
        setInitializing(false);
      }
    }

    initializeAndNavigate();
  }, [user, authLoading]);

  // Always show loading indicator while initializing
  return (
    <View style={styles.loadingContainer}>
      {/* ClientComm Logo */}
      <View style={styles.logoContainer}>
        <MessageSquareText color="#8F0B0B" size={60} />
        <Text style={styles.logoText}>
          Client<Text style={styles.commText}>Comm</Text>
        </Text>
      </View>
      
      <ActivityIndicator size="large" color="#8F0B0B" style={styles.loader} />
    </View>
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
