import React from 'react';
import { Stack, useGlobalSearchParams } from 'expo-router';

export default function SettingsLayout() {
  const { modal } = useGlobalSearchParams();
  const isModal = modal === 'true';

  return (
    <Stack 
      screenOptions={{
        headerShown: false,
        animation: isModal ? 'slide_from_bottom' : 'default',
        presentation: isModal ? 'modal' : 'card',
        animationDuration: 200
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="twilio-test" />
      <Stack.Screen name="company-info" />
      <Stack.Screen name="ai-knowledge" />
      <Stack.Screen name="business-hours" />
      <Stack.Screen name="service-areas" />
    </Stack>
  );
}
