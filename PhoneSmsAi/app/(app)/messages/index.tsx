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

interface Conversation {
  clientId: string;
  lastMessage: Message;
  client: Client;
  unreadCount: number;
  lastReadAt?: string;
}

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
      .map(([clientId, messages]) => {
        const lastMessage = messages[messages.length - 1];
        const client = clients.find(c => c.id === clientId) || {
          id: clientId,
          name: `Unknown (${clientId})`,
          phone: clientId,
          status: 'unverified'
        };

        // Calculate unread messages (messages after last_read_at)
        const unreadCount = messages.filter(msg => 
          msg.direction === 'inbound' && 
          (!client.last_read_at || new Date(msg.created_at) > new Date(client.last_read_at))
        ).length;

        return {
          clientId,
          lastMessage,
          client,
          unreadCount,
          lastReadAt: client.last_read_at
        };
      })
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

  const renderItem = ({ item }: { item: Conversation }) => (
    <Card
      style={[
        styles.card,
        item.unreadCount > 0 && styles.unreadCard
      ]}
      onPress={() => router.push(`/messages/${item.clientId}`)}
    >
      <Card.Title
        title={
          <View style={styles.titleContainer}>
            <Text style={[
              styles.title,
              item.unreadCount > 0 && styles.unreadTitle
            ]}>
              {item.client.name}
            </Text>
            {item.unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadCount}>
                  {item.unreadCount}
                </Text>
              </View>
            )}
          </View>
        }
        subtitle={
          <Text 
            style={[
              styles.subtitle,
              item.unreadCount > 0 && styles.unreadSubtitle
            ]}
            numberOfLines={1}
          >
            {item.lastMessage.body}
          </Text>
        }
        left={(props) => (
          <View>
            <Avatar.Text
              {...props}
              label={item.client.name.substring(0, 2).toUpperCase()}
            />
            {item.unreadCount > 0 && (
              <View style={styles.dotIndicator} />
            )}
          </View>
        )}
      />
      <Text style={styles.timestamp}>
        {formatDistanceToNow(new Date(item.lastMessage.created_at), {
          addSuffix: true,
        })}
      </Text>
    </Card>
  );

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
          renderItem={renderItem}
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
  unreadCard: {
    backgroundColor: '#F0F6FF',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '500',
  },
  unreadTitle: {
    fontWeight: '700',
  },
  subtitle: {
    color: '#666',
  },
  unreadSubtitle: {
    color: '#000',
  },
  unreadBadge: {
    backgroundColor: '#007AFF',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    paddingHorizontal: 6,
  },
  unreadCount: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  dotIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#007AFF',
    borderWidth: 2,
    borderColor: '#FFF',
  },
});
