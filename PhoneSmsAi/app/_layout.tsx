import React from 'react';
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

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PaperProvider theme={appTheme}>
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
