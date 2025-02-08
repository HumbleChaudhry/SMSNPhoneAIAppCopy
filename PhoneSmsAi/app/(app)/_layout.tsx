import React, { useEffect } from 'react';
import { Tabs } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ViewStyle } from 'react-native';
import { useCompanyStore } from '../../src/stores/CompanyStore';

export default function AppLayout() {
  const { user } = useAuth();
  const fetchCompany = useCompanyStore((state) => state.fetchCompany);

  useEffect(() => {
    if (user) {
      fetchCompany();
    }
  }, [user]);

  if (!user) return null;

  // Define the tab bar style outside the options for proper typing
  const getTabBarStyle = ({
    route,
  }: {
    route: { name: string };
  }): ViewStyle => {
    const hideOnScreens = ['index', 'company'];
    return hideOnScreens.some((screen) => route.name.includes(screen))
      ? { display: 'none' }
      : { display: 'flex' };
  };

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: getTabBarStyle({ route }),
      })}
    >
      <Tabs.Screen
        name="index"
        options={{
          href: null,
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
