import React from 'react';
import { AuthProvider } from '../contexts/AuthContext';
import { CompanyProvider } from '../contexts/CompanyContext';
import { ClientProvider } from '../contexts/ClientContext';
import { PaperProvider } from 'react-native-paper';
import { NavigationGuard } from '../src/components/NavigationGuard';
import { Slot } from 'expo-router';

export default function RootLayout() {
  return (
    <AuthProvider>
      <PaperProvider>
        <CompanyProvider>
          <ClientProvider>
            <NavigationGuard />
            <Slot />
          </ClientProvider>
        </CompanyProvider>
      </PaperProvider>
    </AuthProvider>
  );
}
