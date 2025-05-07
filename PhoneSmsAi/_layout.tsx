import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { CompanyProvider } from './contexts/CompanyContext';
import { ClientProvider } from './contexts/ClientContext';
import {
  ThemeProvider as PaperThemeProvider,
  Provider as PaperProvider,
} from 'react-native-paper';
import { NavigationGuard } from './src/components/NavigationGuard';
import { Stack } from 'expo-router';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { Toast } from './src/components/Toast';
import { theme } from './src/theme';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  StyleSheet,
  View,
  ActivityIndicator,
  useColorScheme,
  Text,
} from 'react-native';
import { Asset } from 'expo-asset';
import * as Font from 'expo-font';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as SplashScreen from 'expo-splash-screen';
import { useMessageStore } from './src/stores/MessageStore';
import { preloadMessages } from './lib/messages';
import { useCompanyStore } from './src/stores/CompanyStore';
import { OrientationManager } from './utils/OrientationManager';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { useCallStore } from './src/stores/CallStore';
import IncomingCallNotification from './app/components/call/IncomingCallNotification';
import { MessageSquareText } from 'lucide-react-native';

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
  const { isDarkMode } = useTheme();
  const { startPollingForIncomingCalls, stopPollingForIncomingCalls } =
    useCallStore();

  // Create a theme based on dark mode setting
  const appTheme = {
    ...theme,
    dark: isDarkMode,
    colors: {
      ...theme.colors,
      background: isDarkMode ? '#121212' : '#FFFFFF',
      surface: isDarkMode ? '#1E1E1E' : '#FFFFFF',
      text: isDarkMode ? '#FFFFFF' : '#000000',
    },
  };

  // Only load company once when user is authenticated
  useEffect(() => {
    if (user && !company && !companyLoading && !didInitialLoad) {
      setDidInitialLoad(true);
      loadCompany();
    }
  }, [user, company, companyLoading, didInitialLoad]);

  // Start polling for incoming calls when user is authenticated
  useEffect(() => {
    if (user) {
      startPollingForIncomingCalls();
    } else {
      stopPollingForIncomingCalls();
    }

    return () => {
      stopPollingForIncomingCalls();
    };
  }, [user]);

  // Show loading indicator while loading company data
  if (authLoading || companyLoading) {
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

  return (
    <PaperThemeProvider theme={appTheme}>
      <PaperProvider theme={appTheme}>
        <GestureHandlerRootView style={styles.container}>
          <NavigationGuard />
          <OrientationManager />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: {
                backgroundColor: isDarkMode ? '#121212' : 'white',
              },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" options={{ animation: 'none' }} />
            <Stack.Screen name="(app)" options={{ animation: 'none' }} />
            <Stack.Screen
              name="app-settings"
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="auth/reset-password"
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="dial"
              options={{ animation: 'slide_from_right' }}
            />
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
          <IncomingCallNotification />
        </GestureHandlerRootView>
      </PaperProvider>
    </PaperThemeProvider>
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
        <ThemeProvider>
          <CompanyProvider>
            <ClientProvider>
              <AppContent />
            </ClientProvider>
          </CompanyProvider>
        </ThemeProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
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
