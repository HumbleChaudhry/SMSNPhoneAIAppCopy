import React from 'react';
import { Stack } from 'expo-router';
import { AuthProvider } from '../contexts/AuthContext';
import { CompanyProvider } from '../contexts/CompanyContext';
import { ClientProvider } from '../contexts/ClientContext';
import { PaperProvider } from 'react-native-paper';

export default function RootLayout() {
  return (
    <PaperProvider>
      <AuthProvider>
        <CompanyProvider>
          <ClientProvider>
            <Stack screenOptions={{ headerShown: false }} />
          </ClientProvider>
        </CompanyProvider>
      </AuthProvider>
    </PaperProvider>
  );
}
