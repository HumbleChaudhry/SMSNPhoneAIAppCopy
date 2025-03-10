import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, TouchableOpacity, TextInput } from 'react-native';
import {
  Text,
  Avatar,
  useTheme,
  ActivityIndicator,
  FAB,
  Searchbar,
  Divider,
} from 'react-native-paper';
import { useMessageStore, Message } from '../../../src/stores/MessageStore';
import { useClientStore, Client } from '../../../src/stores/ClientStore';
import { router } from 'expo-router';
import { formatDistanceToNow } from 'date-fns';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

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
  const [searchQuery, setSearchQuery] = useState('');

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

  const filteredConversations = useMemo(() => {
    if (!searchQuery) return conversations;
    return conversations.filter(
      conv => 
        conv.client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conv.client.phone.includes(searchQuery)
    );
  }, [conversations, searchQuery]);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([
        fetchMessages(),
        fetchClients()
      ]);
      setIsLoading(false);
    };
    
    loadData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchMessages(),
      fetchClients()
    ]);
    setRefreshing(false);
  };

  const renderItem = ({ item }: { item: Conversation }) => (
    <TouchableOpacity
      style={styles.conversationItem}
      onPress={() => router.push(`/messages/${item.clientId}`)}
    >
      <Avatar.Text 
        size={50} 
        label={item.client.name.substring(0, 2).toUpperCase()} 
        style={[styles.avatar, item.unreadCount > 0 && styles.unreadAvatar]}
        color="#FFFFFF"
        backgroundColor={item.unreadCount > 0 ? '#ff0000' : '#CCCCCC'}
      />
      
      <View style={styles.conversationContent}>
        <View style={styles.conversationHeader}>
          <Text 
            style={[
              styles.clientName, 
              item.unreadCount > 0 && styles.unreadText
            ]}
            numberOfLines={1}
          >
            {item.client.name}
          </Text>
          <Text style={styles.timestamp}>
            {formatDistanceToNow(new Date(item.lastMessage.created_at), { addSuffix: false })}
          </Text>
        </View>
        
        <View style={styles.messagePreview}>
          <Text 
            numberOfLines={1} 
            style={[
              styles.previewText,
              item.unreadCount > 0 && styles.unreadText
            ]}
          >
            {item.lastMessage.direction === 'outbound' && '↑ '}
            {item.lastMessage.body.length > 40 
              ? `${item.lastMessage.body.substring(0, 40)}...` 
              : item.lastMessage.body}
          </Text>
          
          {item.unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadCount}>
                {item.unreadCount}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  if (isLoading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#ff0000" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <MaterialCommunityIcons name="magnify" size={22} color="#ff0000" style={styles.searchIcon} />
          <TextInput
            placeholder="Search"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
            placeholderTextColor="#666666"
          />
        </View>
      </View>
      
      <FlatList
        data={filteredConversations}
        renderItem={renderItem}
        keyExtractor={(item) => item.clientId}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#ff0000']}
          />
        }
        ItemSeparatorComponent={() => <Divider style={styles.divider} />}
        contentContainerStyle={
          filteredConversations.length === 0 ? styles.emptyList : undefined
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No conversations yet</Text>
          </View>
        }
      />
      
      <FAB
        icon="message-plus"
        style={styles.fab}
        onPress={() => router.push('/messages/compose')}
        color="#FFFFFF"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  searchContainer: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    borderRadius: 20,
    height: 40,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333333',
    padding: 0,
    height: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  conversationItem: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#FFFFFF',
  },
  avatar: {
    marginRight: 12,
  },
  unreadAvatar: {
    backgroundColor: '#ff0000',
  },
  conversationContent: {
    flex: 1,
    justifyContent: 'center',
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  clientName: {
    fontSize: 16,
    fontWeight: '400',
    flex: 1,
    marginRight: 8,
  },
  unreadText: {
    fontWeight: '700',
    color: '#000000',
  },
  timestamp: {
    fontSize: 12,
    color: '#8F8F8F',
  },
  messagePreview: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewText: {
    fontSize: 14,
    color: '#8F8F8F',
    flex: 1,
    marginRight: 8,
  },
  unreadBadge: {
    backgroundColor: '#ff0000',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadCount: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginLeft: 74,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#ff0000',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#8F8F8F',
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
  },
});
