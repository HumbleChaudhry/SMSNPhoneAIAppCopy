import React from 'react';
import { Stack } from 'expo-router';
import { AuthProvider } from '../contexts/AuthContext';
import { CompanyProvider } from '../contexts/CompanyContext';
import { PaperProvider } from 'react-native-paper';

export default function RootLayout() {
  return (
    <PaperProvider>
      <AuthProvider>
        <CompanyProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </CompanyProvider>
      </AuthProvider>
    </PaperProvider>
  );
}
