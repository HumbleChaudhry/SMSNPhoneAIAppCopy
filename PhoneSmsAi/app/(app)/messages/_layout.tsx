import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { useClientStore } from '../../../src/stores/ClientStore';

export default function MessagesLayout() {
  const { clients } = useClientStore();
  const [unreadChatsCount, setUnreadChatsCount] = useState(0);

  // Calculate unread chats count using client store data
  useEffect(() => {
    // Filter clients that have unread messages
    const clientsWithUnread = clients.filter(client => 
      client.unread_count && client.unread_count > 0
    );
    
    // Set the count of clients with unread messages
    setUnreadChatsCount(clientsWithUnread.length);
    
    console.log('Unread chats count:', clientsWithUnread.length);
    console.log('Clients with unread:', clientsWithUnread.map(c => c.name));
  }, [clients]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="index"
        options={{
          title: 'Messages',
          headerTitleAlign: 'center',
          headerBackTitle: 'Back',
          tabBarBadge: unreadChatsCount > 0 ? unreadChatsCount : undefined,
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{
          title: 'Chat',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="compose"
        options={{
          title: 'New Message',
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="theme/[id]"
        options={{
          title: 'Chat Theme',
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="profile"
        options={{
          headerShown: false
        }}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#007AFF',
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.3)',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 15,
    marginTop: 2,
  },
});
