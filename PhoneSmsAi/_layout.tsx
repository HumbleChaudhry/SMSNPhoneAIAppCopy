import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { CompanyProvider } from './contexts/CompanyContext';
import { ClientProvider } from './contexts/ClientContext';
import { ThemeProvider, Provider as PaperProvider } from 'react-native-paper';
import { NavigationGuard } from './src/components/NavigationGuard';
import { Stack } from 'expo-router';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { Toast } from './src/components/Toast';
import { theme } from './src/theme';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { Asset } from 'expo-asset';
import * as Font from 'expo-font';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as SplashScreen from 'expo-splash-screen';
import { useMessageStore } from './src/stores/MessageStore';
import { preloadMessages } from './lib/messages';
import { useCompanyStore } from './src/stores/CompanyStore';
import { OrientationManager } from './utils/OrientationManager';

// Keep splash screen visible while we load resources
SplashScreen.preventAutoHideAsync();

// Function to preload icon fonts
async function preloadFonts() {
  await Font.loadAsync(MaterialIcons.font);
  await Font.loadAsync(MaterialCommunityIcons.font);
}

function AppContent() {
  const { user, loading: authLoading } = useAuth();
  const { company, loadCompany, companyLoading } = useCompanyStore();
  const [didInitialLoad, setDidInitialLoad] = useState(false);
  
  // Only load company once when user is authenticated
  useEffect(() => {
    if (user && !company && !companyLoading && !didInitialLoad) {
      setDidInitialLoad(true);
      loadCompany();
    }
  }, [user, company, companyLoading, didInitialLoad]);
  
  // Show loading indicator while loading company data
  if (authLoading || companyLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#8F0B0B" />
      </View>
    );
  }
  
  return (
    <GestureHandlerRootView style={styles.container}>
      <NavigationGuard />
      <OrientationManager />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: 'white' },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" options={{ animation: 'none' }} />
        <Stack.Screen name="(app)" options={{ animation: 'none' }} />
        <Stack.Screen name="auth/reset-password" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen
          name="settings"
          options={{
            presentation: 'modal',
            animation: 'fade',
            animationDuration: 150,
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="messages/[id]"
          options={{
            animation: 'slide_from_right',
            animationDuration: 200,
            gestureEnabled: true,
            gestureDirection: 'horizontal',
          }}
        />
      </Stack>
      <Toast />
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  const [appIsReady, setAppIsReady] = useState(false);

  useEffect(() => {
    async function prepare() {
      try {
        // Pre-load fonts and other assets
        await preloadFonts();
      } catch (e) {
        console.warn(e);
      } finally {
        // Tell the application to render
        setAppIsReady(true);
      }
    }

    prepare();
  }, []);

  useEffect(() => {
    if (appIsReady) {
      // This tells the splash screen to hide immediately
      SplashScreen.hideAsync();
    }
  }, [appIsReady]);

  if (!appIsReady) {
    return null;
  }

  return (
    <ErrorBoundary>
      <AuthProvider>
        <PaperProvider theme={theme}>
          <CompanyProvider>
            <ClientProvider>
              <AppContent />
            </ClientProvider>
          </CompanyProvider>
        </PaperProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
}); 