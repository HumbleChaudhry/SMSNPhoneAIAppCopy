import React from 'react';
import { Tabs } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function AppLayout() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: '#007AFF',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
      }}
    >
      {/* Hidden route for redirection */}
      <Tabs.Screen
        name="index"
        options={{
          href: null,
        }}
      />

      {/* Main tabs */}
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="apps" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: 'Clients',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="account-group"
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Messages',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="message-text"
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="generators"
        options={{
          title: 'Generators',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="robot" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="cog" size={size} color={color} />
          ),
        }}
      />

      {/* Hidden routes - these will be accessed through stack navigation */}
      <Tabs.Screen
        name="clients/add"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="clients/[id]"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="clients/[id]/edit"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="company/register"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="company/settings"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
