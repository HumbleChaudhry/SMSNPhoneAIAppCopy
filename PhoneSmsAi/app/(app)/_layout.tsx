import React from 'react';
import { Tabs } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { usePathname } from 'expo-router';

export default function AppLayout() {
  const { user } = useAuth();
  const pathname = usePathname();

  // Helper function to determine if a tab should be active
  const isRouteActive = (route: string) => {
    if (route === 'clients') {
      // Keep clients tab active for company registration
      return (
        pathname?.includes('clients') || pathname?.includes('company/register')
      );
    }
    return pathname?.includes(route);
  };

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
          tabBarStyle: isRouteActive('dashboard')
            ? undefined
            : { display: 'none' },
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
          tabBarStyle: isRouteActive('clients')
            ? undefined
            : { display: 'none' },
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
          tabBarStyle: isRouteActive('messages')
            ? undefined
            : { display: 'none' },
        }}
      />
      <Tabs.Screen
        name="generators"
        options={{
          title: 'Generators',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="robot" size={size} color={color} />
          ),
          tabBarStyle: isRouteActive('generators')
            ? undefined
            : { display: 'none' },
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="cog" size={size} color={color} />
          ),
          tabBarStyle: isRouteActive('settings')
            ? undefined
            : { display: 'none' },
        }}
      />

      {/* Hidden routes */}
      <Tabs.Screen
        name="company"
        options={{
          href: null,
          tabBarButton: () => null,
        }}
      />
    </Tabs>
  );
}
