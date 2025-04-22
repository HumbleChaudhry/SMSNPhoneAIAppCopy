import { Stack } from 'expo-router';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { View, ActivityIndicator } from 'react-native';
import { useEffect } from 'react';

export default function CompanyLayout() {
  const { fetchCompanies } = useCompanyStore();

  useEffect(() => {
    // Ensure companies are fetched when this layout loads
    fetchCompanies();
  }, [fetchCompanies]);

  // Return the Stack with both screens instead of redirecting
  // This allows the correct screen to be rendered based on the URL
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'none',
      }}
    >
      <Stack.Screen name="select" />
      <Stack.Screen name="register" />
    </Stack>
  );
}
