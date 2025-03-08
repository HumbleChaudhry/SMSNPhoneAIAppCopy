import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, Alert } from 'react-native';
import {
  Text,
  Card,
  Avatar,
  useTheme,
  ActivityIndicator,
  FAB,
} from 'react-native-paper';
import { useMessageStore, Message } from '../../../src/stores/MessageStore';
import { useClientStore, Client } from '../../../src/stores/ClientStore';
import { router } from 'expo-router';
import { formatDistanceToNow } from 'date-fns';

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
  const [isLoading, setIsLoading] = useState(true);

  const conversations = useMemo(() => {
    const clientMap = new Map(clients.map(c => [c.id, c]));
    
    const messageGroups: Record<string, Message[]> = messages.reduce((acc, msg) => {
      if (!acc[msg.client_id]) {
        acc[msg.client_id] = [];
      }
      acc[msg.client_id].push(msg);
      return acc;
    }, {} as Record<string, Message[]>);

    return Object.entries(messageGroups)
      .map(([clientId, msgs]) => {
        const client = clientMap.get(clientId) || {
          id: clientId,
          name: `Unknown (${clientId})`,
          phone: clientId,
          status: 'unverified',
          company_id: '',
          created_at: new Date().toISOString(),
          last_read_at: undefined
        } as Client;

        msgs.sort((a, b) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        
        const lastMessage = msgs[0];
        const unreadCount = msgs.filter(msg => 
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

  const showToast = (message: string) => {
    Alert.alert(message);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        await Promise.all([
          fetchMessages(),
          fetchClients()
        ]);
      } catch (error) {
        console.error('Error fetching data:', error);
        showToast('Failed to load messages');
      } finally {
        setIsLoading(false);
        setRefreshing(false);
      }
    };

    fetchData();
  }, []);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchMessages();
    } finally {
      setRefreshing(false);
    }
  }, [fetchMessages]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#ff0000" />
      </View>
    );
  }

  const renderItem = ({ item }: { item: Conversation }) => (
    <Card
      style={[
        styles.messageItem,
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
              tintColor="#ff0000"
              colors={['#ff0000']}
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
    backgroundColor: '#fff',
  },
  messageItem: {
    backgroundColor: '#f8f8f8',
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ff000020',
    elevation: 2,
    shadowColor: '#ff0000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#ff0000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    backgroundColor: '#ff0000',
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
    backgroundColor: '#ff0000',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  timestamp: {
    fontSize: 12,
    opacity: 0.5,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
});
