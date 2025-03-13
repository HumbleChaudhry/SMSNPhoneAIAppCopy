import React from 'react';
import { Stack } from 'expo-router';

export default function GeneratorsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      {/* These screens are now handled outside this layout */}
      {/* <Stack.Screen name="[id]" /> */}
      {/* <Stack.Screen name="new" /> */}
    </Stack>
  );
}
