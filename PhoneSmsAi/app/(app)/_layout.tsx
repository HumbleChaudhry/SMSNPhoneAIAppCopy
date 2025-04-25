import React, {
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
} from 'react';
import { Tabs, usePathname, router, useFocusEffect } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { CompanyHeader } from '../../src/components/CompanyHeader';
import { useMessageStore } from '../../src/stores/MessageStore';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Animated,
  Platform,
} from 'react-native';
import { Badge, Text } from 'react-native-paper';
import { ScreenErrorBoundary } from '../../src/components/ScreenErrorBoundary';
import { useCompanyStore } from '../../src/stores/CompanyStore';
import { useClientStore } from '../../src/stores/ClientStore';
import { useUnreadMessageCount } from '../../src/hooks/useUnreadMessageCount';
import { BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';
import { ParamListBase, RouteProp } from '@react-navigation/native';

export default function AppLayout() {
  const pathname = usePathname();
  const lastClientsRoute = useRef<string>('/clients');
  const lastScheduleRoute = useRef<string>('/schedule');
  const { companyLoading, company } = useCompanyStore();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const { clients } = useClientStore();
  const { messages } = useMessageStore();
  const unreadCount = useUnreadMessageCount();

  // Initialize message subscription only when we have a valid company
  useEffect(() => {
    if (!company || !company.id) return;

    // Initialize message subscription
    console.log('Setting up message subscription with company:', company.id);
    useMessageStore.getState().subscribeToMessages();

    // Also preload messages if we have a company
    useMessageStore
      .getState()
      .fetchMessages()
      .catch((err) => console.error('Error preloading messages:', err));

    return () => {
      // Use the new unsubscribeFromMessages method
      useMessageStore.getState().unsubscribeFromMessages();
    };
  }, [company?.id]);

  // Store the last clients route when navigating
  useEffect(() => {
    if (pathname.startsWith('/clients')) {
      lastClientsRoute.current = pathname;
    } else if (pathname.startsWith('/schedule')) {
      lastScheduleRoute.current = pathname;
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

  // Calculate unread chats count based on unread messages now
  const unreadChatsCount = useMemo(
    () => {
      // Skip if no company or messages
      if (!company || !messages.length) return 0;
      
      // Count unique phone numbers that have unread messages
      const phoneNumbersWithUnread = new Set();
      
      // Keep track of which phone numbers have AI enabled
      const phoneNumbersWithAI = new Set();
      
      // First identify phone numbers with AI enabled
      clients.forEach(client => {
        if (client.preferences?.aiAutoResponseEnabled === true && client.phone) {
          phoneNumbersWithAI.add(client.phone);
        }
      });
      
      messages.forEach(msg => {
        // Only count inbound messages without read_at for this company
        if (msg.direction === 'inbound' && 
            !msg.read_at && 
            msg.company_id === company.id && 
            msg.from_number) {
          
          // Skip if this phone number has AI auto-responses enabled
          if (phoneNumbersWithAI.has(msg.from_number)) {
            return;
          }
          
          phoneNumbersWithUnread.add(msg.from_number);
        }
      });
      
      const count = phoneNumbersWithUnread.size;
      
      // DEBUG: Log unread chat count details
      console.log('UNREAD CHATS COUNT (from messages):', count);
      if (count > 0) {
        console.log('Phone numbers with unread messages:', 
          Array.from(phoneNumbersWithUnread)
        );
      }
      if (phoneNumbersWithAI.size > 0) {
        console.log('Phone numbers with AI auto-responses (excluded from unread count):', 
          Array.from(phoneNumbersWithAI)
        );
      }
      return count;
    },
    [messages, company?.id, clients]
  );

  const handleTabPress = (route: string) => {
    if (route === '/clients') {
      if (pathname.startsWith(route)) {
        // If already in clients tab, go to main clients screen
        router.replace('/clients');
      } else {
        // If coming from another tab, go to last clients route
        router.push(lastClientsRoute.current);
      }
    } else if (route === '/schedule') {
      if (pathname.startsWith(route)) {
        // If already in schedule tab, go to main schedule screen
        router.replace('/schedule');
      } else {
        // If coming from another tab, go to last schedule route
        router.push(lastScheduleRoute.current);
      }
    }
  };

  // Add focus effect to refresh messages when messages tab is focused
  useFocusEffect(
    useCallback(() => {
      // Only run when messages tab is active
      if (pathname.startsWith('/messages')) {
        console.log('Messages tab focused, refreshing messages for unread counts');
        useMessageStore.getState().fetchMessages()
          .catch(err => console.error('Error refreshing messages on tab focus:', err));
      }
    }, [pathname])
  );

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
                route.name === 'index' || route.name === 'settings'
                  ? { display: 'none' as const, width: 0 }
                  : route.name === 'schedule'
                  ? styles.centerTabStyle
                  : undefined,
              tabBarStyle: {
                backgroundColor: '#FFFFFF',
                height: 60,
                paddingBottom: 8,
                paddingTop: 8,
                ...(Platform.OS === 'android'
                  ? {
                      elevation: 8,
                      borderTopWidth: 0,
                      shadowOpacity: 0,
                    }
                  : {
                      borderTopWidth: 1,
                      borderTopColor: '#E0E0E0',
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: -1 },
                      shadowOpacity: 0.1,
                      shadowRadius: 2,
                    }),
              },
              tabBarActiveTintColor: '#8F0B0B',
              tabBarInactiveTintColor: '#8F8F8F',
              tabBarLabelStyle: {
                fontSize: 12,
                fontWeight: '500',
              },
              lazy: true,
            })}
            initialRouteName="dashboard"
            backBehavior="history"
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
                  <MaterialCommunityIcons
                    name="view-dashboard"
                    size={28}
                    color={color}
                  />
                ),
              }}
            />
            <Tabs.Screen
              name="messages"
              options={{
                title: 'Chats',
                tabBarIcon: ({ color }) => (
                  <View>
                    <MaterialCommunityIcons
                      name="chat"
                      size={28}
                      color={color}
                    />
                    {unreadChatsCount > 0 && (
                      <Badge style={styles.badge} size={18}>
                        {unreadChatsCount > 99 ? '99+' : unreadChatsCount}
                      </Badge>
                    )}
                  </View>
                ),
              }}
            />
            <Tabs.Screen
              name="schedule"
              options={{
                title: 'Schedule',
                tabBarIcon: ({ color }) => (
                  <View style={styles.centerTabIconContainer}>
                    <MaterialCommunityIcons
                      name="calendar"
                      size={32}
                      color={color}
                    />
                  </View>
                ),
              }}
            />
            <Tabs.Screen
              name="dial"
              options={{
                title: 'Phone',
                tabBarIcon: ({ color }) => (
                  <MaterialCommunityIcons
                    name="phone"
                    size={28}
                    color={color}
                  />
                ),
                href: '/dial',
              }}
            />
            <Tabs.Screen
              name="generators"
              options={{
                title: 'Generators',
                tabBarIcon: ({ color }) => (
                  <MaterialCommunityIcons
                    name="robot"
                    size={28}
                    color={color}
                  />
                ),
              }}
            />
            <Tabs.Screen
              name="clients"
              options={{
                title: 'Clients',
                tabBarIcon: ({ color }) => (
                  <MaterialCommunityIcons
                    name="account-group"
                    size={28}
                    color={color}
                  />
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
  },
  centerTabStyle: {
    // Make the center tab a bit more prominent
    marginTop: -8,
    elevation: 4, // For Android shadow
    shadowColor: '#000', // iOS shadow
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  centerTabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
});
