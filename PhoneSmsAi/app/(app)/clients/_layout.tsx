import React from 'react';
import { Stack } from 'expo-router';

export default function ClientsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen 
        name="new"
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen name="[id]" />
      <Stack.Screen name="[id]/generators/index" />
      <Stack.Screen name="[id]/generators/[generatorId]" />
      <Stack.Screen 
        name="company/register"
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen name="company/settings" />
    </Stack>
  );
}
