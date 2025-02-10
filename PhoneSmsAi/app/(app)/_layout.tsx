import React, { useEffect } from 'react';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CompanyHeader } from '../../src/components/CompanyHeader';
import { useMessageStore } from '../../src/stores/MessageStore';

export default function AppLayout() {
  // Initialize message subscription
  useEffect(() => {
    const unsubscribe = useMessageStore.getState().subscribeToMessages();
    return () => unsubscribe();
  }, []);

  return (
    <Tabs
      screenOptions={({ route }) => ({
        header: () => <CompanyHeader />,
        tabBarItemStyle:
          route.name === 'index' ? { display: 'none', width: 0 } : undefined,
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
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="view-dashboard"
              size={size}
              color={color}
            />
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
    </Tabs>
  );
}
