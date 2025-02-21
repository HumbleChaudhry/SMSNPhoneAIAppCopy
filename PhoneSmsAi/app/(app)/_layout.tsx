import React, { useEffect, useRef } from 'react';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CompanyHeader } from '../../src/components/CompanyHeader';
import { useMessageStore } from '../../src/stores/MessageStore';
import { usePathname, router } from 'expo-router';

export default function AppLayout() {
  const pathname = usePathname();
  const lastClientsRoute = useRef<string>('/clients');

  // Initialize message subscription
  useEffect(() => {
    const unsubscribe = useMessageStore.getState().subscribeToMessages();
    return () => unsubscribe();
  }, []);

  // Store the last clients route when navigating
  useEffect(() => {
    if (pathname.startsWith('/clients')) {
      lastClientsRoute.current = pathname;
    }
  }, [pathname]);

  const handleTabPress = (route: string) => {
    if (pathname.startsWith(route)) {
      // If already in clients tab, go to main clients screen
      router.replace('/clients');
    } else {
      // If coming from another tab, go to last clients route
      router.push(lastClientsRoute.current);
    }
  };

  return (
    <Tabs
      screenOptions={({ route }) => ({
        header: () => <CompanyHeader />,
        tabBarItemStyle:
          route.name === 'index' || route.name === 'settings' ? { display: 'none', width: 0 } : undefined,
        tabBarStyle: {
          backgroundColor: '#000000',
          borderTopWidth: 0,
        },
        tabBarActiveTintColor: '#ffffff',
        tabBarInactiveTintColor: '#ff0000',
        tabBarLabelStyle: {
          fontSize: 12,
        },
      })}
      initialRouteName="dashboard"
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="view-dashboard" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: 'Clients',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="account-group" size={24} color={color} />
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            handleTabPress('/clients');
          },
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Messages',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="message-text" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="generators"
        options={{
          title: 'Generators',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="robot" size={24} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
