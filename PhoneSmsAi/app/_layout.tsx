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

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PaperProvider theme={appTheme}>
          <CompanyProvider>
            <ClientProvider>
              <NavigationGuard />
              <Stack 
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: 'white' }
                }}
              >
                <Stack.Screen name="index" />
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="(app)" />
              </Stack>
              <Toast />
            </ClientProvider>
          </CompanyProvider>
        </PaperProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
