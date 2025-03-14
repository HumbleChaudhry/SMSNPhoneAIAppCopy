import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, TouchableOpacity, TextInput, Vibration, ToastAndroid, Platform, Alert } from 'react-native';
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
  Snackbar,
} from 'react-native-paper';
import { useMessageStore, Message } from '../../../src/stores/MessageStore';
import { useClientStore, Client } from '../../../src/stores/ClientStore';
import { router, useRouter } from 'expo-router';
import { formatDistanceToNow } from 'date-fns';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { supabase } from '../../../lib/supabase';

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
  const router = useRouter();
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [handlingRealtimeMessage, setHandlingRealtimeMessage] = useState(false);
  const [initialDataLoaded, setInitialDataLoaded] = useState(false);

  const conversations = useMemo(() => {
    if (!clients.length || !messages.length) return [];

    const clientMap = new Map(clients.map(c => [c.id, c]));
    
    // Group messages by client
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

        // Sort messages by date descending
        msgs.sort((a, b) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        
        const lastMessage = msgs[0];
        
        // Calculate unread count based on:
        // 1. Messages marked as inbound
        // 2. That arrived after client.last_read_at
        // 3. Override with any unreadCounts from real-time notifications
        const calculatedUnreadCount = msgs.filter(msg => 
          msg.direction === 'inbound' && 
          (!client.last_read_at || new Date(msg.created_at) > new Date(client.last_read_at))
        ).length;
        
        // Use local state unread count if it exists, otherwise use calculated count
        // or fall back to client.unread_count from the database
        const unreadCount = unreadCounts[clientId] || 
                           calculatedUnreadCount || 
                           client.unread_count || 0;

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
  }, [messages, clients, unreadCounts]);

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    
    const query = searchQuery.toLowerCase();
    return conversations.filter(item => 
      item.client.name.toLowerCase().includes(query) || 
      item.client.phone.toLowerCase().includes(query) ||
      (item.lastMessage && item.lastMessage.body.toLowerCase().includes(query))
    );
  }, [conversations, searchQuery]);

  useEffect(() => {
    if (!company) return;

    const loadData = async () => {
      setIsLoading(true);
      try {
        await Promise.all([
          fetchMessages(),
          fetchClients()
        ]);
        // Mark that we've loaded data at least once
        setInitialDataLoaded(true);
      } finally {
        setIsLoading(false);
      }
    };
    
    // Only do the full load if we haven't loaded data yet
    if (!initialDataLoaded) {
      loadData();
    } else {
      // If we already have data, just refresh in the background without showing loader
      Promise.all([fetchMessages(), fetchClients()]).catch(err => 
        console.error('Error refreshing data:', err)
      );
    }
  }, [company?.id, lastUpdated]);

  useEffect(() => {
    // Only set up subscription once
    console.log('Setting up messages screen realtime subscription');
    
    // Set up real-time subscription for new messages
    const subscription = supabase
      .channel('public:messages')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: 'direction=eq.inbound', // Only listen for incoming messages
      }, payload => {
        // Process new message and update UI
        handleNewMessage(payload.new);
      })
      .subscribe();
      
    // Also listen for read_at changes to update unread counts
    const readSubscription = supabase
      .channel('messages:read_updates')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        filter: 'direction=eq.inbound', // Only inbound messages can be marked as read
      }, () => {
        // Just refresh clients to get updated unread counts
        fetchClients();
      })
      .subscribe();
      
    return () => {
      subscription.unsubscribe();
      readSubscription.unsubscribe();
    };
  }, []);
  
  // Create a simple showToast function
  const showToast = (message: string) => {
    // Use platform-specific toast implementations
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    } else if (Platform.OS === 'ios') {
      // For iOS, use Snackbar from react-native-paper
      setSnackbarMessage(message);
      setSnackbarVisible(true);
    } else {
      // Fallback for web or other platforms
      console.log(message);
    }
  };
  
  // Handle new incoming message
  const handleNewMessage = (newMessage: any) => {
    // Set the flag to indicate we're handling a realtime message
    setHandlingRealtimeMessage(true);
    
    // Fetch messages to update the list
    fetchMessages()
      .then(() => {
        // The database triggers will handle updating unread counts
        // We just need to show notifications to the user
        const clientId = newMessage.client_id;
        const client = clients.find(c => c.id === clientId);
        
        if (client) {
          // Show toast notification and vibrate
          showToast(`New message from ${client.name}`);
          Vibration.vibrate();
        }
      })
      .finally(() => {
        // Clear the flag when done
        setHandlingRealtimeMessage(false);
      });
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchMessages(),
      fetchClients()
    ]);
    setRefreshing(false);
  };

  const renderItem = ({ item }) => {
    const hasUnread = item.unreadCount > 0;
    
    return (
      <TouchableOpacity
        style={styles.conversationItem}
        onPress={() => router.push(`/messages/${item.clientId}`)}
      >
        <Avatar.Text 
          size={50} 
          label={item.client.name.substring(0, 2).toUpperCase()} 
          style={[styles.avatar, hasUnread && styles.unreadAvatar]}
          color="#FFFFFF"
          backgroundColor={hasUnread ? '#8f0b0b' : '#CCCCCC'}
        />
        
        <View style={styles.conversationContent}>
          <View style={styles.conversationHeader}>
            <Text 
              style={[styles.clientName, hasUnread && styles.unreadText]}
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
              style={[styles.previewText, hasUnread && styles.unreadText]}
            >
              {item.lastMessage.direction === 'outbound' && '↑ '}
              {item.lastMessage.body}
            </Text>
            
            {hasUnread && (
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
  };

  if (!company) {
    return (
      <View style={styles.centered}>
        <Text>Please select a company first</Text>
      </View>
    );
  }

  if ((!initialDataLoaded && (clientsLoading || messagesLoading)) && !handlingRealtimeMessage) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#8f0b0b" size="large" />
        <Text style={styles.loadingText}>Loading messages...</Text>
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
      
      {messagesLoading && !handlingRealtimeMessage && filteredConversations.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator color="#8f0b0b" size="large" />
          <Text style={styles.loadingText}>Loading messages...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredConversations}
          renderItem={renderItem}
          keyExtractor={(item) => item.clientId}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#8f0b0b']}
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
      )}
      
      <FAB
        icon="message-plus"
        style={styles.fab}
        onPress={() => router.push('/messages/compose')}
        color="#FFFFFF"
      />
      
      {/* Add Snackbar for iOS toast */}
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
        action={{
          label: 'Dismiss',
          onPress: () => setSnackbarVisible(false),
        }}>
        {snackbarMessage}
      </Snackbar>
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
    backgroundColor: '#8f0b0b',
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
    backgroundColor: '#8f0b0b',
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
    backgroundColor: '#8f0b0b',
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
