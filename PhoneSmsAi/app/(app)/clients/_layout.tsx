import React from 'react';
import { Stack } from 'expo-router';

export default function ClientsLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: '#007AFF',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Clients',
        }}
      />
      <Stack.Screen
        name="new"
        options={{
          title: 'Add Client',
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{
          title: 'Client Details',
        }}
      />
      <Stack.Screen
        name="company/register"
        options={{
          title: 'Company Registration',
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="company/settings"
        options={{
          title: 'Company Settings',
        }}
      />
    </Stack>
  );
}
