import React, { useEffect, useRef, useState } from 'react';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { CompanyHeader } from '../../src/components/CompanyHeader';
import { useMessageStore } from '../../src/stores/MessageStore';
import { usePathname, router } from 'expo-router';
import { View, StyleSheet, ActivityIndicator, Animated } from 'react-native';
import { Badge, Text } from 'react-native-paper';
import { ScreenErrorBoundary } from '../../src/components/ScreenErrorBoundary';
import { useCompanyStore } from '../../src/stores/CompanyStore';
import { useClientStore } from '../../src/stores/ClientStore';

export default function AppLayout() {
  const pathname = usePathname();
  const lastClientsRoute = useRef<string>('/clients');
  const { companyLoading } = useCompanyStore();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const { clients } = useClientStore();
  const [unreadChatsCount, setUnreadChatsCount] = useState(0);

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

  // Handle fade animation when loading changes
  useEffect(() => {
    if (!companyLoading) {
      // Fade in content when loading completes
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    } else {
      // Reset opacity when loading starts
      fadeAnim.setValue(0);
    }
  }, [companyLoading, fadeAnim]);

  // Calculate unread chats count
  useEffect(() => {
    // Filter clients that have unread messages
    const clientsWithUnread = clients.filter(client => 
      client.unread_count && client.unread_count > 0
    );
    
    // Set the count of clients with unread messages
    setUnreadChatsCount(clientsWithUnread.length);
  }, [clients]);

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
    <ScreenErrorBoundary>
      {companyLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8F0B0B" />
          <Text style={styles.loadingText}>Loading company data...</Text>
        </View>
      ) : (
        <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
          <Tabs
            screenOptions={({ route }) => ({
              header: () => <CompanyHeader />,
              tabBarItemStyle:
                route.name === 'index' || route.name === 'settings' ? { display: 'none', width: 0 } : undefined,
              tabBarStyle: {
                backgroundColor: '#FFFFFF',
                borderTopWidth: 1,
                borderTopColor: '#E0E0E0',
                height: 60,
                paddingBottom: 8,
                paddingTop: 8,
              },
              tabBarActiveTintColor: '#8F0B0B',
              tabBarInactiveTintColor: '#8F8F8F',
              tabBarLabelStyle: {
                fontSize: 12,
                fontWeight: '500',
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
                tabBarIcon: ({ color, size }) => (
                  <MaterialCommunityIcons name="view-dashboard" size={28} color={color} />
                ),
              }}
            />
            <Tabs.Screen
              name="clients"
              options={{
                title: 'Clients',
                tabBarIcon: ({ color, size }) => (
                  <MaterialCommunityIcons name="account-group" size={28} color={color} />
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
                title: 'Chats',
                tabBarIcon: ({ color, size }) => (
                  <View>
                    <MaterialCommunityIcons name="chat" size={28} color={color} />
                    {unreadChatsCount > 0 && (
                      <Badge
                        style={styles.badge}
                        size={18}
                      >
                        {unreadChatsCount > 99 ? '99+' : unreadChatsCount}
                      </Badge>
                    )}
                  </View>
                ),
                tabBarBadge: unreadChatsCount > 0 ? unreadChatsCount : undefined,
              }}
            />
            <Tabs.Screen
              name="generators"
              options={{
                title: 'Generators',
                tabBarIcon: ({ color, size }) => (
                  <MaterialCommunityIcons name="robot" size={28} color={color} />
                ),
              }}
            />
          </Tabs>
        </Animated.View>
      )}
    </ScreenErrorBoundary>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    marginTop: 16,
    color: '#666666',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    backgroundColor: '#8F0B0B',
  }
});
