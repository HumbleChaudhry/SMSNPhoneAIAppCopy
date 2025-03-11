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
  List,
  IconButton,
} from 'react-native-paper';
import { useMessageStore, Message } from '../../../src/stores/MessageStore';
import { useClientStore, Client } from '../../../src/stores/ClientStore';
import { router } from 'expo-router';
import { formatDistanceToNow } from 'date-fns';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCompanyStore } from '../../../src/stores/CompanyStore';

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
  const { company, lastUpdated } = useCompanyStore();
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const conversations = useMemo(() => {
    if (!clients.length || !messages.length) return [];

    const clientMap = new Map();
    clients.forEach(client => {
      clientMap.set(client.id, {
        id: client.id,
        name: client.name || 'Unknown',
        phone: client.phone,
        lastMessage: null,
        lastMessageDate: null,
        unreadCount: client.unread_count || 0
      });
    });

    messages.forEach(message => {
      const client = clientMap.get(message.client_id);
      if (client) {
        if (!client.lastMessageDate || new Date(message.created_at) > new Date(client.lastMessageDate)) {
          client.lastMessage = message.body;
          client.lastMessageDate = message.created_at;
        }
      }
    });

    return Array.from(clientMap.values())
      .filter(client => client.lastMessage)
      .sort((a, b) => new Date(b.lastMessageDate).getTime() - new Date(a.lastMessageDate).getTime());
  }, [clients, messages]);

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    
    const query = searchQuery.toLowerCase();
    return conversations.filter(item => 
      item.name.toLowerCase().includes(query) || 
      item.phone.toLowerCase().includes(query) ||
      (item.lastMessage && item.lastMessage.toLowerCase().includes(query))
    );
  }, [conversations, searchQuery]);

  useEffect(() => {
    if (!company) return;
    const loadData = async () => {
      await Promise.all([
        fetchMessages(),
        fetchClients()
      ]);
    };
    
    loadData();
  }, [company?.id, lastUpdated]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchMessages(),
      fetchClients()
    ]);
    setRefreshing(false);
  };

  const renderItem = ({ item }: { item: any }) => {
    if (!item || !item.name) {
      console.log('Invalid item:', item);
      return null;
    }

    return (
      <TouchableOpacity
        style={styles.conversationItem}
        onPress={() => router.push(`/messages/${item.id}`)}
      >
        <Avatar.Text 
          size={50} 
          label={(item.name || "").substring(0, 2).toUpperCase()} 
          style={[styles.avatar, item.unreadCount > 0 && styles.unreadAvatar]}
          color="#FFFFFF"
          backgroundColor={item.unreadCount > 0 ? '#ff0000' : '#CCCCCC'}
        />
        
        <View style={styles.conversationContent}>
          <View style={styles.conversationHeader}>
            <Text 
              style={[
                styles.clientName, 
                ((item.client?.has_unread || item.unreadCount > 0) && styles.unreadText)
              ]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
            <Text style={styles.timestamp}>
              {formatDistanceToNow(new Date(item.lastMessageDate || new Date()), { addSuffix: false })}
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
              {item.lastMessage?.direction === 'outbound' && '↑ '}
              {typeof item.lastMessage === 'string' 
                ? (item.lastMessage.length > 40 
                    ? `${item.lastMessage.substring(0, 40)}...` 
                    : item.lastMessage)
                : item.lastMessage?.body || 'No message content'
              }
            </Text>
            
            {item.unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadCount}>
                  {item.unreadCount > 99 ? '99+' : item.unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (!company) {
    return (
      <View style={styles.centered}>
        <Text>Please select a company first</Text>
      </View>
    );
  }

  if ((clientsLoading || messagesLoading) && !refreshing) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#ff0000" />
        <Text style={styles.loadingText}>Loading conversations...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <IconButton 
            icon="magnify" 
            size={20} 
            iconColor="#666666"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search conversations..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>
      
      <FlatList
        data={filteredConversations}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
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
            <Text style={styles.emptyText}>
              {searchQuery ? 'No conversations match your search' : 'No conversations yet'}
            </Text>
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
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: '#8F8F8F',
  },
});
