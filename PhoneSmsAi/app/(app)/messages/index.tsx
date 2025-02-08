import React, { useEffect } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import {
  Text,
  Card,
  Avatar,
  useTheme,
  ActivityIndicator,
  FAB,
} from 'react-native-paper';
import { useMessageStore } from '../../../src/stores/MessageStore';
import { useClientStore } from '../../../src/stores/ClientStore';
import { router } from 'expo-router';
import { formatDistanceToNow } from 'date-fns';

export default function MessagesScreen() {
  const theme = useTheme();
  const {
    messages,
    fetchMessages,
    loading: messagesLoading,
  } = useMessageStore();
  const { clients, fetchClients, loading: clientsLoading } = useClientStore();

  // Fetch data when component mounts
  useEffect(() => {
    fetchMessages();
    fetchClients();
  }, []);

  if (messagesLoading || clientsLoading) {
    return <ActivityIndicator style={styles.loading} />;
  }

  // Group messages by client
  const messagesByClient = messages.reduce((acc, message) => {
    if (!message.client_id) return acc; // Skip if no client_id
    if (!acc[message.client_id]) {
      acc[message.client_id] = [];
    }
    acc[message.client_id].push(message);
    return acc;
  }, {} as Record<string, typeof messages>);

  // Get latest message for each client
  const conversations = Object.entries(messagesByClient)
    .map(([clientId, msgs]) => {
      const client = clients.find((c) => c.id === clientId);
      if (!client) return null; // Skip if client not found
      const latestMessage = msgs[0]; // Messages are already sorted by date
      return {
        client,
        latestMessage,
        unreadCount: msgs.filter((m) => m.direction === 'inbound' && !m.read)
          .length,
      };
    })
    .filter(Boolean); // Remove null entries

  return (
    <View style={styles.container}>
      {conversations.length === 0 ? (
        <View style={styles.emptyState}>
          <Text>No messages yet</Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.client.id}
          renderItem={({ item }) => (
            <Card
              style={styles.card}
              onPress={() => router.push(`/messages/${item.client.id}`)}
            >
              <Card.Title
                title={item.client.name}
                subtitle={item.latestMessage.content}
                left={(props) => (
                  <Avatar.Text
                    {...props}
                    label={item.client.name.substring(0, 2).toUpperCase()}
                  />
                )}
                right={(props) =>
                  item.unreadCount > 0 ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{item.unreadCount}</Text>
                    </View>
                  ) : null
                }
              />
              <Text style={styles.timestamp}>
                {formatDistanceToNow(new Date(item.latestMessage.created_at), {
                  addSuffix: true,
                })}
              </Text>
            </Card>
          )}
        />
      )}
      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => router.push('/messages/compose')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  card: {
    margin: 8,
    marginBottom: 0,
  },
  badge: {
    backgroundColor: '#007AFF',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  timestamp: {
    fontSize: 12,
    opacity: 0.5,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
