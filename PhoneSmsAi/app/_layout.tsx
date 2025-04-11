import React, { useEffect, useState } from 'react';
import { AuthProvider } from '../contexts/AuthContext';
import { CompanyProvider } from '../contexts/CompanyContext';
import { ClientProvider } from '../contexts/ClientContext';
import { ThemeProvider, Provider as PaperProvider } from 'react-native-paper';
import { NavigationGuard } from '../src/components/NavigationGuard';
import { Stack } from 'expo-router';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { Toast } from '../src/components/Toast';
import { appTheme } from '../src/theme';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { TransitionPresets } from '@react-navigation/stack';
import { Easing } from 'react-native';
import { theme } from '../src/theme';
import { Asset } from 'expo-asset';
import * as Font from 'expo-font';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as SplashScreen from 'expo-splash-screen';
import { useMessageStore } from '../src/stores/MessageStore';
import { preloadMessages } from '../lib/messages';

// Keep splash screen visible while we load resources
SplashScreen.preventAutoHideAsync();

// Function to preload icon fonts
async function preloadFonts() {
  await Font.loadAsync(MaterialIcons.font);
  await Font.loadAsync(MaterialCommunityIcons.font);
}


export default function RootLayout() {
  const [appIsReady, setAppIsReady] = useState(false);

  useEffect(() => {
    async function prepare() {
      try {
        // Pre-load fonts and other assets
        await preloadFonts();
        
        // Set up the real-time message subscription
        const unsubscribe = useMessageStore.getState().subscribeToMessages();
        
        // Preload all messages in the background
        preloadMessages().catch(err => console.error('Background message preload error:', err));
        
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
              <GestureHandlerRootView style={styles.container}>
                <NavigationGuard />
                <Stack 
                  screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: 'white' }
                  }}
                >
                  <Stack.Screen name="index" />
                  <Stack.Screen name="(auth)" options={{ animation: 'none' }} />
                  <Stack.Screen name="(app)" options={{ animation: 'none' }} />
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
