import React from 'react';
import { Stack } from 'expo-router';

export default function SettingsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="twilio-test" />
      <Stack.Screen name="company-info" />
      <Stack.Screen name="ai-knowledge" />
      <Stack.Screen name="business-hours" />
      <Stack.Screen name="service-areas" />
    </Stack>
  );
}
