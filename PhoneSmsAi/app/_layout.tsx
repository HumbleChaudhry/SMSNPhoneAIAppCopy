import React, { useEffect, useState } from 'react';
import { AuthProvider } from '../contexts/AuthContext';
import { CompanyProvider } from '../contexts/CompanyContext';
import { ClientProvider } from '../contexts/ClientContext';
import { ThemeProvider, Provider as PaperProvider } from 'react-native-paper';
import { NavigationGuard } from '../src/components/NavigationGuard';
import { Stack } from 'expo-router';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { Toast } from '../src/components/Toast';
import { theme } from '../src/theme';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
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

// Keep splash screen visible while we load resources
SplashScreen.preventAutoHideAsync();

// Helper to preload fonts
const preloadFonts = async () => {
  await Font.loadAsync({
    ...MaterialIcons.font,
    ...MaterialCommunityIcons.font,
  });
};

export default function RootLayout() {
  const [appIsReady, setAppIsReady] = useState(false);

  useEffect(() => {
    async function prepare() {
      try {
        // Pre-load fonts and other assets
        await preloadFonts();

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
                  </Stack>
                  <Toast />
                  <LoadingOverlay />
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
