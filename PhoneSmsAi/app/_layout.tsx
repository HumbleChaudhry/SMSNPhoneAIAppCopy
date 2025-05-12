import React, { useEffect, useState, useRef } from 'react';
import { AuthProvider } from '../contexts/AuthContext';
import { CompanyProvider } from '../contexts/CompanyContext';
import { ClientProvider } from '../contexts/ClientContext';
import { ThemeProvider, Provider as PaperProvider } from 'react-native-paper';
import { NavigationGuard } from '../src/components/NavigationGuard';
import { Stack, router, usePathname, useSegments } from 'expo-router';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { Toast } from '../src/components/Toast';
import { theme } from '../src/theme';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, AppState, Platform, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { Easing } from 'react-native';
import { Asset } from 'expo-asset';
import * as Font from 'expo-font';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as SplashScreen from 'expo-splash-screen';
import { useMessageStore } from '../src/stores/MessageStore';
import { preloadMessages } from '../lib/messages';
import { OrientationManager } from '../utils/OrientationManager';
import { LoadingOverlay } from '../src/components/LoadingOverlay';
import { CompanySwitchProvider } from '../src/contexts/CompanySwitchContext';
import { CompanySwitchManager } from '../src/components/CompanySwitchManager';
import * as Notifications from 'expo-notifications';
import * as Linking from 'expo-linking';
import PendingInvitations from './components/PendingInvitations';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCompanyStore } from '../src/stores/CompanyStore';
import { ActivityIndicator, Text } from 'react-native-paper';
import { MessageSquareText } from 'lucide-react-native';
import { registerForPushNotificationsAsync, setupNotificationHandlers } from '../src/services/notifications';

// Keep splash screen visible while we load resources
SplashScreen.preventAutoHideAsync();

// Set up notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Helper to preload fonts
const preloadFonts = async () => {
  await Font.loadAsync({
    ...MaterialIcons.font,
    ...MaterialCommunityIcons.font,
  });
};

// Set up background notification handling
function setupBackgroundNotificationHandlers() {
  // Listen for background/terminated app notifications
  const notificationListener = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data;
    console.log('[Background] Notification tapped, data:', data);
    
    // Handle navigation based on notification data
    if (data.clientId) {
      setTimeout(() => {
        // If this is a human attention notification, navigate to the client's conversation
        if (data.needsHumanAttention) {
          console.log('Navigating to conversation needing human attention:', data.clientId);
          Linking.openURL(`${Linking.createURL('/messages/')}${data.clientId}`);
        } else {
          // Regular message notification
          Linking.openURL(`${Linking.createURL('/messages/')}${data.clientId}`);
        }
      }, 1000); // Short delay to ensure app is ready
    } else if (data.phoneNumber) {
      setTimeout(() => {
        Linking.openURL(`${Linking.createURL('/messages/')}${data.phoneNumber}`);
      }, 1000);
    }
  });

  // Track app state changes to reinitialize handlers if needed
  const appStateSubscription = AppState.addEventListener('change', (nextAppState) => {
    if (nextAppState === 'active') {
      console.log('App has come to the foreground');
    }
  });
  
  // Return cleanup function
  return () => {
    Notifications.removeNotificationSubscription(notificationListener);
    appStateSubscription.remove();
  };
}

// Custom Navigation Guard component to forcibly redirect from company select if needed
function CompanyNavigationGuard() {
  const { user } = useAuth();
  const pathname = usePathname();
  const segments = useSegments();
  const initialCheckRef = useRef(false);
  const navigationExecutedRef = useRef(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // Only run this check once on app startup
    if (initialCheckRef.current) return;
    initialCheckRef.current = true;

    async function checkCompanyAndRedirect() {
      // Only check if we're logged in and at the company select screen
      if (!user) {
        setChecking(false);
        return;
      }

      try {
        // Check if we have a stored company and haven't navigated yet
        const companyData = await AsyncStorage.getItem('SELECTED_COMPANY');
        
        // Only navigate away FROM company select screen
        // This prevents redundant navigation if we're already going to dashboard
        if (companyData && pathname === '/(auth)/company/select' && !navigationExecutedRef.current) {
          // Prevent duplicate navigations by setting the flag first
          navigationExecutedRef.current = true;
          
          // We have a company but we're on the select screen - redirect to dashboard
          const parsedCompany = JSON.parse(companyData);
          console.log('*** NAVIGATION GUARD: Found stored company, redirecting from SELECT to dashboard', parsedCompany.name);
          
          // Set company in store
          await useCompanyStore.getState().setCompany(parsedCompany);
          
          // Only navigate if we're actually on the company select screen
          router.replace('/(app)/dashboard');
        } else if (companyData && !navigationExecutedRef.current) {
          // If we're not on company select but have a company, just load it silently
          navigationExecutedRef.current = true;
          const parsedCompany = JSON.parse(companyData);
          console.log('*** NAVIGATION GUARD: Found stored company, loading silently:', parsedCompany.name);
          await useCompanyStore.getState().setCompany(parsedCompany);
        }
      } catch (error) {
        console.error('Error checking company in navigation guard:', error);
      } finally {
        setChecking(false);
      }
    }

    checkCompanyAndRedirect();
  }, [user, pathname]);

  // Don't block rendering once the check is complete
  return null;
}

export default function RootLayout() {
  const [appIsReady, setAppIsReady] = useState(false);
  const initialCheckRef = useRef(false);
  const [initializing, setInitializing] = useState(true);

  // Handle initial app startup and assets loading
  useEffect(() => {
    async function prepare() {
      try {
        // Pre-load fonts and other assets
        await preloadFonts();

        // Set up notification categories for reply support
        if (Platform.OS === 'ios') {
          await Notifications.setNotificationCategoryAsync('message', [
            {
              identifier: 'reply',
              buttonTitle: 'Reply',
              options: {
                opensAppToForeground: false,
              },
              textInput: {
                submitButtonTitle: 'Send',
                placeholder: 'Reply...'
              }
            }
          ]);
        }

        // Register for push notifications
        const token = await registerForPushNotificationsAsync();
        if (token) {
          console.log('Push notification token registered:', token);
        }

        // Set up notification handlers
        setupNotificationHandlers();

        // Set up background notification handlers
        setupBackgroundNotificationHandlers();

        // DO NOT set up message subscription or preload messages here
        // They will be set up after login and company selection in (app)/_layout.tsx

        // You can also preload images here if needed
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
              <CompanySwitchProvider>
                <CompanySwitchManager />
                <LoadingOverlay />
                <PendingInvitations />
                <GestureHandlerRootView style={styles.container}>
                  <NavigationGuard />
                  <OrientationManager />
                  <CompanyNavigationGuard />
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      contentStyle: { backgroundColor: 'white' },
                    }}
                  >
                    <Stack.Screen name="index" />
                    <Stack.Screen
                      name="(auth)"
                      options={{ animation: 'none' }}
                    />
                    <Stack.Screen
                      name="(app)"
                      options={{ animation: 'none' }}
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
                    <Stack.Screen
                      name="dev-tools"
                      options={{
                        presentation: 'modal',
                        animation: 'slide_from_bottom',
                        animationDuration: 200,
                        gestureEnabled: true,
                        gestureDirection: 'vertical',
                      }}
                    />
                    <Stack.Screen
                      name="assets-generator"
                      options={{
                        presentation: 'modal',
                        animation: 'slide_from_bottom',
                        animationDuration: 200,
                        gestureEnabled: true,
                        gestureDirection: 'vertical',
                      }}
                    />
                  </Stack>
                  <Toast />
                  
                </GestureHandlerRootView>
              </CompanySwitchProvider>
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
