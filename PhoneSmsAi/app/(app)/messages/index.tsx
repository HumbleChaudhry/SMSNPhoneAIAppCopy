import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, TouchableOpacity, TextInput, Platform } from 'react-native';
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
import { useFocusEffect } from '@react-navigation/native';

interface Conversation {
  phoneNumber: string;
  lastMessage: Message;
  client: Client | null;
  clientId: string | null;
  unreadCount: number;
  lastReadAt: string | null;
  messages: Message[];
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
  const isRefreshing = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (isRefreshing.current || !initialDataLoaded) return;
      
      console.log('Messages screen focused, refreshing data silently');
      
      isRefreshing.current = true;
      
      Promise.all([fetchMessages(), fetchClients()])
        .catch(err => console.error('Error refreshing on focus:', err))
        .finally(() => {
          isRefreshing.current = false;
        });
      
      return () => {
        // Cleanup on blur
      };
    }, [initialDataLoaded, fetchMessages, fetchClients])
  );

  const conversations = useMemo(() => {
    if (!messages.length || !company?.id || !company?.twilio_phone_number) {
      console.log('Early return due to:', {
        messagesLength: messages.length,
        companyId: company?.id,
        twilio_number: company?.twilio_phone_number
      });
      return [] as Conversation[];
    }

    console.log('Starting message grouping with:', {
      totalMessages: messages.length,
      companyId: company.id,
      twilio_number: company.twilio_phone_number,
      sampleMessages: messages.slice(0, 2).map(m => ({
        id: m.id,
        direction: m.direction,
        from_number: m.from_number || m.metadata?.from,
        to_number: m.to_number || m.metadata?.to
      }))
    });

    const clientMap = new Map(clients.map(c => [c.phone, c]));
    
    // First group messages by the non-company phone number
    const messageGroups = messages.reduce((acc, msg) => {
      // For inbound messages: 'from_number' is the client/unknown number, 'to_number' is our Twilio number
      // For outbound messages: 'to_number' is the client/unknown number, 'from_number' is our Twilio number
      const fromNumber = msg.from_number || msg.metadata?.from;
      const toNumber = msg.to_number || msg.metadata?.to;
      
      // Get the non-company phone number
      let contactNumber = msg.direction === 'inbound' ? fromNumber : toNumber;
      
      // Verify this message involves our Twilio number
      const twilioNumber = msg.direction === 'inbound' ? toNumber : fromNumber;
      if (twilioNumber !== company.twilio_phone_number) {
        console.log('Skipping message - wrong Twilio number:', {
          id: msg.id,
          direction: msg.direction,
          from_number: fromNumber,
          to_number: toNumber,
          twilioNumber,
          companyTwilioNumber: company.twilio_phone_number
        });
        return acc;
      }

      // Normalize the contact's phone number
      if (contactNumber) {
        // Remove any non-digit characters
        contactNumber = contactNumber.replace(/\D/g, '');
        // Ensure it starts with a plus if it's a valid number
        if (contactNumber.length >= 10) {
          contactNumber = contactNumber.startsWith('+') ? contactNumber : `+${contactNumber}`;
        }
      }

      if (!contactNumber) {
        console.log('Skipping message - no contact number:', {
          id: msg.id,
          direction: msg.direction,
          from_number: fromNumber,
          to_number: toNumber
        });
        return acc;
      }

      if (!acc[contactNumber]) {
        acc[contactNumber] = [];
      }
      acc[contactNumber].push(msg);
      return acc;
    }, {} as Record<string, Message[]>);

    console.log('Message groups created:', {
      totalGroups: Object.keys(messageGroups).length,
      phoneNumbers: Object.keys(messageGroups),
      sampleGroup: Object.entries(messageGroups)[0] ? {
        phoneNumber: Object.keys(messageGroups)[0],
        messageCount: (Object.values(messageGroups)[0] as Message[]).length,
        sampleMessage: {
          id: (Object.values(messageGroups)[0] as Message[])[0].id,
          direction: (Object.values(messageGroups)[0] as Message[])[0].direction,
          from_number: (Object.values(messageGroups)[0] as Message[])[0].from_number,
          to_number: (Object.values(messageGroups)[0] as Message[])[0].to_number
        }
      } : 'No groups created'
    });

    // Type assertion to help TypeScript understand the structure
    return (Object.entries(messageGroups) as [string, Message[]][])
      .map(([phoneNumber, msgs]) => {
        // Sort messages by date descending first to get the latest message
        msgs.sort((a: Message, b: Message) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        
        const lastMessage = msgs[0];
        // Find client by phone number
        const client = clientMap.get(phoneNumber);
        
        const conversation = {
          phoneNumber,
          lastMessage,
          client: client || null,
          clientId: client?.id || null,
          unreadCount: msgs.filter((m: Message) => !m.read_at && m.direction === 'inbound').length,
          lastReadAt: client?.last_read_at || null,
          messages: msgs
        } as Conversation;

        console.log('Created conversation:', {
          phoneNumber,
          hasClient: !!client,
          messageCount: msgs.length,
          lastMessageDate: lastMessage.created_at
        });

        return conversation;
      })
      .sort((a: Conversation, b: Conversation) => 
        new Date(b.lastMessage.created_at).getTime() - 
        new Date(a.lastMessage.created_at).getTime()
      );
  }, [messages, clients, company?.id, company?.twilio_phone_number]);

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    
    const query = searchQuery.toLowerCase();
    return conversations.filter((convo: Conversation) => 
      // Search in all messages of the conversation
      convo.messages.some((msg: Message) => msg.body.toLowerCase().includes(query)) ||
      // Also allow searching by phone number
      convo.phoneNumber.toLowerCase().includes(query)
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
  
  // Make the showToast function completely empty
  const showToast = (message: string) => {
    // FULLY DISABLED - don't do anything, not even logging
    // This ensures it can't accidentally show toasts
  };
  
  // Make the handleNewMessage function 100% silent
  const handleNewMessage = (newMessage: any) => {
    if (handlingRealtimeMessage) return;
    
    setHandlingRealtimeMessage(true);
    
    console.log('Handling new message from:', newMessage.client_id);
    
    fetchMessages()
      .then(() => {
        // Don't show any notification, don't vibrate, don't toast
        // Just silently update the messages
      })
      .finally(() => {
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

  const renderItem = ({ item }: { item: any }) => {
    const hasUnread = item.unreadCount > 0;
    const isUnknownClient = !item.client;
    
    return (
      <TouchableOpacity
        style={styles.conversationItem}
        onPress={() => router.push(`/messages/${item.clientId || item.phoneNumber}`)}
      >
        <TouchableOpacity 
          style={styles.avatarContainer}
          onPress={() => {
            if (isUnknownClient) {
              // For unknown clients, redirect to new client page with phone pre-filled
              router.push({
                pathname: '/clients/new',
                params: { phone: item.phoneNumber }
              });
            } else {
              router.push(`/messages/${item.clientId}`);
            }
          }}
        >
          <Avatar.Text 
            size={50} 
            label={isUnknownClient ? '?' : (item.client?.name?.substring(0, 2) || '?').toUpperCase()} 
            style={[styles.avatar, hasUnread && styles.unreadAvatar]}
            color="#FFFFFF"
            theme={{
              colors: {
                primary: hasUnread ? '#8f0b0b' : '#CCCCCC',
              }
            }}
          />
        </TouchableOpacity>
        
        <View style={styles.conversationContent}>
          <View style={styles.conversationHeader}>
            <Text 
              style={[styles.clientName, hasUnread && styles.unreadText]}
              numberOfLines={1}
            >
              {isUnknownClient ? item.phoneNumber : item.client.name}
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

  // Check if we have any messages for the current company
  const hasMessagesInCompany = useMemo(() => {
    return messages.some(msg => msg.company_id === company.id);
  }, [messages, company?.id]);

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
          keyExtractor={(item) => item.phoneNumber}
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
                {searchQuery ? 'No conversations match your search' : 
                 !hasMessagesInCompany ? 'No messages in this company yet' : 
                 'No conversations found'}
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
      
      {/* DISABLED: No Snackbar notifications */}
      {/* 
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
      */}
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
  avatarContainer: {
    marginRight: 12,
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
