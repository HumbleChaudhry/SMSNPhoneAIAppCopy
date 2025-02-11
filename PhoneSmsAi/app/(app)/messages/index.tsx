import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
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
import { Message } from '../../../src/stores/MessageStore';

export default function MessagesScreen() {
  const theme = useTheme();
  const {
    messages,
    fetchMessages,
    loading: messagesLoading,
  } = useMessageStore();
  const { clients, fetchClients, loading: clientsLoading } = useClientStore();
  const [refreshing, setRefreshing] = useState(false);

  // Move useMemo before any conditional returns
  const conversations = useMemo(() => {
    const groups = messages.reduce<Record<string, Message[]>>((acc, message) => {
      const clientId = message.client_id;
      if (!acc[clientId]) {
        acc[clientId] = [];
      }
      acc[clientId].push(message);
      return acc;
    }, {});

    return Object.entries(groups)
      .map(([clientId, messages]) => ({
        clientId,
        lastMessage: messages[messages.length - 1],
        client: clients.find(c => c.id === clientId) || {
          id: clientId,
          name: `Unknown (${clientId})`,
          phone: clientId,
          status: 'unverified'
        }
      }))
      .sort((a, b) => 
        new Date(b.lastMessage.created_at).getTime() - 
        new Date(a.lastMessage.created_at).getTime()
      );
  }, [messages, clients]);

  // Fetch data when component mounts
  useEffect(() => {
    fetchMessages();
    fetchClients();
  }, []);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchMessages();
    } finally {
      setRefreshing(false);
    }
  }, [fetchMessages]);

  // Move loading check after all hooks
  if (messagesLoading || clientsLoading) {
    return <ActivityIndicator style={styles.loading} />;
  }

  return (
    <View style={styles.container}>
      {conversations.length === 0 ? (
        <View style={styles.emptyState}>
          <Text>No messages yet</Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.clientId}
          renderItem={({ item }) => (
            <Card
              style={styles.card}
              onPress={() => router.push(`/messages/${item.clientId}`)}
            >
              <Card.Title
                title={item.client.name}
                subtitle={item.lastMessage.body}
                left={(props) => (
                  <Avatar.Text
                    {...props}
                    label={item.client.name.substring(0, 2).toUpperCase()}
                  />
                )}
              />
              <Text style={styles.timestamp}>
                {formatDistanceToNow(new Date(item.lastMessage.created_at), {
                  addSuffix: true,
                })}
              </Text>
            </Card>
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          }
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
  listContent: {
    padding: 16,
  },
});
