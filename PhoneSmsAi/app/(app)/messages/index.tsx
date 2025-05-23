import React, {
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Platform,
} from 'react-native';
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

// Update Message interface to include needs_human flag and enhanced metadata
interface ExtendedMessage extends Message {
  needs_human?: boolean;
  metadata?: {
    from?: string;
    to?: string;
    intent?: string;
    needs_human_attention?: boolean;
    message_type?: string;
  };
}

interface Conversation {
  phoneNumber: string;
  lastMessage: ExtendedMessage;
  client: Client | null;
  clientId: string | null;
  unreadCount: number;
  lastReadAt: string | null;
  messages: ExtendedMessage[];
  aiEnabled?: boolean;
  needsHumanAttention?: boolean;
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
        .catch((err) => console.error('Error refreshing on focus:', err))
        .finally(() => {
          isRefreshing.current = false;
        });

      return () => {
        // Cleanup on blur
      };
    }, [initialDataLoaded, fetchMessages, fetchClients])
  );

  // Add this function to check if a conversation needs human attention
  const checkNeedsHumanAttention = useCallback((messages: ExtendedMessage[]): boolean => {
    // Sort messages by creation time (newest first)
    const sortedMessages = [...messages].sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    
    // Check if any message has the needs_human flag
    for (const msg of sortedMessages) {
      if (msg.needs_human) {
        console.log('Found message with needs_human flag:', {
          id: msg.id.substring(0, 8),
          body: msg.body.substring(0, 20) + '...'
        });
        return true;
      }
      
      // Check metadata for needs_human_attention flag
      if (msg.metadata && 
          (msg.metadata.needs_human_attention === true || 
           msg.metadata.intent === 'needs_human')) {
        console.log('Found message with needs_human_attention in metadata:', {
          id: msg.id.substring(0, 8),
          metadata: JSON.stringify(msg.metadata).substring(0, 50) + '...'
        });
        return true;
      }
    }
    
    return false;
  }, []); // Memoize for performance

  const conversations = useMemo(() => {
    console.log('===== Building Conversations =====');

    // Return empty array if we don't have what we need
    if (
      !messages ||
      !messages.length ||
      !company?.id ||
      !company?.twilio_phone_number
    ) {
      console.log('Missing required data for conversations');
      console.log('Messages length:', messages?.length || 0);
      console.log('Company ID:', company?.id || 'N/A');
      console.log('Twilio number:', company?.twilio_phone_number || 'N/A');
      console.log('================================');
      return [] as Conversation[];
    }

    // Debug: Check for messages with null client_id
    const nullClientMessages = messages.filter((msg) => msg.client_id === null);
    console.log('Messages with null client_id:', nullClientMessages.length);

    // CRITICAL FOR DEBUGGING: Detailed log of messages with null client_id
    if (nullClientMessages.length > 0) {
      console.log('============== MESSAGES WITH NULL CLIENT_ID ==============');
      nullClientMessages.forEach((msg, i) => {
        console.log(`Null client msg ${i + 1}:`, {
          id: msg.id,
          from: msg.from_number,
          to: msg.to_number,
          company_id: msg.company_id,
          body: msg.body.substring(0, 20),
          direction: msg.direction,
          created_at: msg.created_at,
        });
      });
      console.log('==========================================================');
    }

    console.log('Total messages count:', messages.length);
    console.log('Company ID:', company.id);
    console.log('Twilio number:', company.twilio_phone_number);

    // First pass: collect all messages by phone number
    const conversationMap = new Map<string, Conversation>();

    // Process function to check if AI should be disabled for a conversation based on messages
    const checkAiEnabled = (messages: ExtendedMessage[]): boolean => {
      // Sort messages by creation time (newest first)
      const sortedMessages = [...messages].sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      
      // Check if any message needs human attention
      if (checkNeedsHumanAttention(sortedMessages)) {
        return false; // AI should be disabled
      }
      
      // Find the last outbound message
      const lastOutboundMessage = sortedMessages.find(msg => msg.direction === 'outbound');
      
      // Check if the last outbound message contains a human attention flag
      if (lastOutboundMessage && 
          (lastOutboundMessage.body.includes("human assistant will help you") || 
           (lastOutboundMessage.metadata && 'intent' in lastOutboundMessage.metadata && 
            lastOutboundMessage.metadata.intent === 'needs_human'))) {
        return false; // AI disabled
      }
      
      return true; // AI enabled by default
    };

    // SPECIAL HANDLING: First process messages with null client_id
    // to ensure they're included in conversations
    nullClientMessages.forEach((msg) => {
      // Skip if message doesn't belong to this company
      if (msg.company_id !== company.id) return;

      const fromNumber = String(msg.from_number || msg.metadata?.from || '');
      const toNumber = String(msg.to_number || msg.metadata?.to || '');

      // Handle messages with missing to_number but valid from_number
      if (fromNumber && !toNumber) {
        console.log(
          'SPECIAL CASE: Message with null client_id has from_number but missing to_number:',
          {
            id: msg.id,
            from: fromNumber,
            direction: msg.direction,
            client_id: msg.client_id,
            created_at: msg.created_at,
          }
        );

        // For inbound messages with null client_id, we can assume they were sent to our Twilio number
        if (msg.direction === 'inbound') {
          // Check if we already have a conversation for this phone number
          let conversation = conversationMap.get(fromNumber);

          if (!conversation) {
            // Find the client by phone number
            const client = clients.find((c) => c.phone === fromNumber);

            conversation = {
              phoneNumber: fromNumber,
              lastMessage: msg,
              client: client || null,
              clientId: client?.id || null,
              unreadCount: 0, // Start with 0, we'll calculate this from messages
              lastReadAt: null,
              messages: [],
            };

            console.log(
              `Created special conversation for ${fromNumber} with missing to_number:`,
              {
                messageId: msg.id,
                direction: msg.direction,
              }
            );

            conversationMap.set(fromNumber, conversation);
          }

          // Add this message to the conversation
          conversation.messages.push(msg);

          // Update the conversation's last message if this one is newer
          if (
            new Date(msg.created_at) >
            new Date(conversation.lastMessage.created_at)
          ) {
            conversation.lastMessage = msg;
          }
          return; // Continue to next message
        }
      }

      // Skip if missing required data (both numbers)
      if (!fromNumber || !toNumber) {
        console.log('Skipping null client_id message with missing numbers:', {
          id: msg.id,
          from: fromNumber,
          to: toNumber,
        });
        return;
      }

      // Verify this message involves our Twilio number
      const twilioNumber = msg.direction === 'inbound' ? toNumber : fromNumber;
      if (twilioNumber !== company.twilio_phone_number) {
        console.log(
          'Skipping null client_id message with non-matching Twilio number:',
          {
            id: msg.id,
            twilioNumber,
            companyTwilioNumber: company.twilio_phone_number,
          }
        );
        return;
      }

      // Get the client's phone number (the non-Twilio number)
      const phoneNumber = msg.direction === 'inbound' ? fromNumber : toNumber;

      // Check if we already have a conversation for this phone number
      let conversation = conversationMap.get(phoneNumber);

      if (!conversation) {
        // Find the client by phone number
        const client = clients.find((c) => c.phone === phoneNumber);

        conversation = {
          phoneNumber,
          lastMessage: msg,
          client: client || null,
          clientId: client?.id || null,
          unreadCount: 0, // Start with 0, we'll calculate this from messages
          lastReadAt: null,
          messages: [],
        };

        console.log(
          `New conversation from null client_id message for ${phoneNumber}:`,
          {
            messageId: msg.id,
            from: msg.from_number,
            to: msg.to_number,
            direction: msg.direction,
          }
        );

        conversationMap.set(phoneNumber, conversation);
      }

      // Add this message to the conversation
      conversation.messages.push(msg);

      // Update the conversation's last message if this one is newer
      if (
        new Date(msg.created_at) > new Date(conversation.lastMessage.created_at)
      ) {
        conversation.lastMessage = msg;
      }
    });

    // Process the rest of the messages
    messages.forEach((msg) => {
      // CRITICAL FIX: Don't skip null client_id messages here - they may have been missed in the first pass
      // if (msg.client_id === null) return;

      // Skip if message doesn't belong to this company
      if (msg.company_id !== company.id) return;

      const fromNumber = String(msg.from_number || msg.metadata?.from || '');
      const toNumber = String(msg.to_number || msg.metadata?.to || '');

      // Handle messages with missing to_number but valid from_number
      if (fromNumber && !toNumber) {
        // For inbound messages we can assume they were sent to our Twilio number
        if (msg.direction === 'inbound') {
          // Check if we already have a conversation for this phone number
          let conversation = conversationMap.get(fromNumber);

          if (!conversation) {
            // Find the client by phone number
            const client = clients.find((c) => c.phone === fromNumber);

            conversation = {
              phoneNumber: fromNumber,
              lastMessage: msg,
              client: client || null,
              clientId: client?.id || null,
              unreadCount: 0, // Start with 0, we'll calculate this from messages
              lastReadAt: null,
              messages: [],
            };

            console.log(
              `Created regular conversation for ${fromNumber} with missing to_number:`,
              {
                messageId: msg.id,
                clientId: msg.client_id,
                direction: msg.direction,
              }
            );

            conversationMap.set(fromNumber, conversation);
          }

          // Add this message to the conversation
          conversation.messages.push(msg);

          // Update the conversation's last message if this one is newer
          if (
            new Date(msg.created_at) >
            new Date(conversation.lastMessage.created_at)
          ) {
            conversation.lastMessage = msg;
          }
          return; // Continue to next message
        }
      }

      // Skip if missing required data
      if (!fromNumber || !toNumber) return;

      // Verify this message involves our Twilio number
      const twilioNumber = msg.direction === 'inbound' ? toNumber : fromNumber;
      if (twilioNumber !== company.twilio_phone_number) return;

      // Get the client's phone number
      const phoneNumber = msg.direction === 'inbound' ? fromNumber : toNumber;

      // Check if we have this conversation already
      let conversation = conversationMap.get(phoneNumber);

      if (!conversation) {
        // Find the client by phone number
        const client = clients.find((c) => c.phone === phoneNumber);

        conversation = {
          phoneNumber,
          lastMessage: msg,
          client: client || null,
          clientId: client?.id || null,
          unreadCount: 0, // Start with 0, we'll calculate this from messages
          lastReadAt: null,
          messages: [],
        };

        conversationMap.set(phoneNumber, conversation);
      }

      // Update conversation with this message
      if (
        new Date(msg.created_at) > new Date(conversation.lastMessage.created_at)
      ) {
        conversation.lastMessage = msg;
      }
      conversation.messages.push(msg);
    });

    const result = Array.from(conversationMap.values());
    
    // Calculate unread counts for each conversation
    const calculateUnreadCounts = (conversation: Conversation) => {
      // Only count as unread if AI is NOT enabled
      // If AI is enabled, we don't want to show unread indicators
      if (conversation.aiEnabled && 
          conversation.client?.preferences?.aiAutoResponseEnabled === true) {
        conversation.unreadCount = 0; // Force to 0 for AI-handled conversations
      } else {
        // Calculate unread count based on messages that don't have read_at
        // ONLY count inbound messages without read_at
        conversation.unreadCount = conversation.messages.filter(msg => 
          msg.direction === 'inbound' && !msg.read_at
        ).length;
      }
      return conversation;
    };
    
    // Make sure this function is called when processing conversations
    result.forEach(conversation => {
      // Check for AI enabled status first
      conversation.aiEnabled = checkAiEnabled(conversation.messages);
      
      // Check if conversation needs human attention
      conversation.needsHumanAttention = checkNeedsHumanAttention(conversation.messages);
      
      // Calculate unread counts
      calculateUnreadCounts(conversation);
    });
    
    // Sort conversations by last message timestamp
    result.sort(
      (a, b) =>
        new Date(b.lastMessage.created_at).getTime() -
        new Date(a.lastMessage.created_at).getTime()
    );

    console.log('Total conversations:', result.length);
    // DEBUG: Check unread counts in conversations
    console.log('Conversations with unread messages:', 
      result.filter(c => c.unreadCount > 0).length);
    
    // DEBUG: Log conversations that need human attention
    const humanAttentionConversations = result.filter(c => c.needsHumanAttention);
    console.log('Conversations needing human attention:', humanAttentionConversations.length);
    
    if (humanAttentionConversations.length > 0) {
      console.log('Human attention conversation details:', 
        humanAttentionConversations.map(c => ({
          name: c.client?.name || 'Unknown',
          phone: c.phoneNumber,
          aiEnabled: c.aiEnabled,
          hasUnread: c.unreadCount > 0,
          lastMessage: c.lastMessage.body.substring(0, 15) + '...',
        }))
      );
    }
    
    if (result.filter(c => c.unreadCount > 0).length > 0) {
      console.log('Unread conversation details:', 
        result.filter(c => c.unreadCount > 0)
          .map(c => ({
            name: c.client?.name || 'Unknown',
            phone: c.phoneNumber,
            unreadCount: c.unreadCount,
            messageCount: c.messages.length,
            inboundWithoutReadAt: c.messages.filter(m => m.direction === 'inbound' && !m.read_at).length,
            unreadMessageIds: c.messages.filter(m => m.direction === 'inbound' && !m.read_at)
              .map(m => ({ id: m.id.substring(0, 6), body: m.body.substring(0, 15) + '...' }))
          }))
      );
    }
    console.log('================================');
    return result;
  }, [messages, clients, company?.id, company?.twilio_phone_number]);

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) {
      // Add debug logs for unfiltered conversations
      console.log(
        'Unread chats count:',
        conversations.reduce(
          (count, convo) => count + (convo.unreadCount || 0),
          0
        )
      );
      console.log(
        'Clients with unread:',
        conversations
          .filter((convo) => convo.unreadCount > 0)
          .map((convo) => convo.client?.name || convo.phoneNumber)
      );
      return conversations;
    }

    const query = searchQuery.toLowerCase();
    return conversations.filter((convo: Conversation) => {
      // Search in all messages of the conversation
      const hasMatchingMessage = convo.messages.some((msg: ExtendedMessage) =>
        msg.body.toLowerCase().includes(query)
      );

      // Search by phone number
      const matchesPhoneNumber = convo.phoneNumber
        .toLowerCase()
        .includes(query);

      // Search by client name (if available)
      const matchesClientName =
        convo.client?.name?.toLowerCase().includes(query) || false;

      return hasMatchingMessage || matchesPhoneNumber || matchesClientName;
    });
  }, [conversations, searchQuery]) as Conversation[];

  useEffect(() => {
    if (!company) return;

    const loadData = async () => {
      setIsLoading(true);
      try {
        await Promise.all([fetchMessages(), fetchClients()]);
        
        // Attempt to associate orphaned messages with clients
        await useMessageStore.getState().refreshClientAssociations();
        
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
      Promise.all([fetchMessages(), fetchClients()])
        .then(() => useMessageStore.getState().refreshClientAssociations())
        .catch((err) => console.error('Error refreshing data:', err));
    }
  }, [company?.id, lastUpdated]);

  useEffect(() => {
    // Only set up subscription once
    console.log('Setting up messages screen realtime subscription');

    // Set up real-time subscription for new messages
    const subscription = supabase
      .channel('public:messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: 'direction=eq.inbound', // Only listen for incoming messages
        },
        (payload) => {
          // Process new message and update UI
          handleNewMessage(payload.new);
        }
      )
      .subscribe();

    // Also listen for read_at changes to update unread counts
    const readSubscription = supabase
      .channel('messages:read_updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: 'direction=eq.inbound', // Only inbound messages can be marked as read
        },
        () => {
          // Just refresh clients to get updated unread counts
          fetchClients();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
      readSubscription.unsubscribe();
    };
  }, []);

  // Add this effect to ensure real-time updates for human attention status
  useEffect(() => {
    // Set up subscription to listen for message updates that affect human attention
    const subscription = supabase
      .channel('human_attention_updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
        },
        () => {
          // Refresh data when messages are updated
          Promise.all([fetchMessages(), fetchClients()]).catch(console.error);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'clients',
        },
        () => {
          // Refresh clients when client preferences are updated
          fetchClients().catch(console.error);
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchMessages, fetchClients]);

  // Make the showToast function completely empty
  const showToast = (message: string) => {
    // FULLY DISABLED - don't do anything, not even logging
    // This ensures it can't accidentally show toasts
  };

  // Make the handleNewMessage function 100% silent
  const handleNewMessage = (newMessage: any) => {
    if (!newMessage || !company?.id) return;

    const fromNumber = String(
      newMessage.from_number || newMessage.metadata?.from || ''
    );
    const toNumber = String(
      newMessage.to_number || newMessage.metadata?.to || ''
    );

    if (!fromNumber || !toNumber) return;

    const twilioNumber =
      newMessage.direction === 'inbound' ? toNumber : fromNumber;
    if (twilioNumber !== company.twilio_phone_number) return;

    // Force a refresh of clients to update unread counts
    fetchClients().catch(err => console.error('Error refreshing clients after new message:', err));

    // We don't automatically navigate to the chat anymore
    // Just update the conversation data if needed
    console.log('New message received, waiting for user to open chat');

    // The toast notification will be shown by the MessageStore subscription
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetchMessages(), fetchClients()]);
      // After fetching messages and clients, try to associate orphaned messages
      await useMessageStore.getState().refreshClientAssociations();
    } catch (error) {
      console.error('Error during refresh:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const hasUnread = item.unreadCount > 0;
    const isUnknownClient = !item.client;
    // Only show AI badge if AI is explicitly enabled
    const aiEnabled = item.client?.preferences?.aiAutoResponseEnabled === true;
    // Check if this conversation needs human attention
    const needsHumanAttention = item.needsHumanAttention || false;
    
    // Debug log for human attention status
    if (needsHumanAttention) {
      console.log('Rendering conversation with human attention flag:', {
        client: isUnknownClient ? 'Unknown' : item.client?.name,
        phone: item.phoneNumber,
        aiEnabled,
        messageCount: item.messages.length
      });
    }
    
    // Function to handle opening a conversation
    const handleOpenConversation = (phoneNumber: string, clientId?: string) => {
      // Mark messages as read when opening the conversation
      if (hasUnread) {
        useMessageStore.getState().markMessagesAsRead(phoneNumber)
          .catch(err => console.error('Error marking messages as read:', err));
      }
      
      // Navigate to the conversation
      if (clientId) {
        router.push(`/messages/${clientId}`);
      } else {
        router.push(`/messages/${phoneNumber}`);
      }
    };

    return (
      <TouchableOpacity
        style={styles.conversationItem}
        onPress={() => handleOpenConversation(item.phoneNumber, item.clientId)}
      >
        <TouchableOpacity
          style={styles.avatarContainer}
          onPress={() => {
            if (isUnknownClient) {
              // For unknown clients, redirect to new client page with phone pre-filled
              router.push({
                pathname: '/clients/new',
                params: { phone: item.phoneNumber },
              });
            } else {
              handleOpenConversation(item.phoneNumber, item.clientId);
            }
          }}
        >
          <Avatar.Text
            size={50}
            label={
              isUnknownClient
                ? '?'
                : (item.client?.name?.substring(0, 2) || '?').toUpperCase()
            }
            style={[
              styles.avatar, 
              hasUnread && styles.unreadAvatar,
              needsHumanAttention && styles.humanAttentionAvatar
            ]}
            color="#FFFFFF"
            theme={{
              colors: {
                primary: needsHumanAttention ? '#e74c3c' : (hasUnread ? '#8f0b0b' : '#CCCCCC'),
              },
            }}
          />
        </TouchableOpacity>

        <View style={styles.conversationContent}>
          <View style={styles.conversationHeader}>
            <Text
              style={[
                styles.clientName, 
                hasUnread && styles.unreadText,
                needsHumanAttention && styles.humanAttentionText
              ]}
              numberOfLines={1}
            >
              {isUnknownClient ? item.phoneNumber : item.client.name}
              {needsHumanAttention && ' 🚨'}
            </Text>
            <Text style={styles.timestamp}>
              {formatDistanceToNow(new Date(item.lastMessage.created_at), {
                addSuffix: false,
              })}
            </Text>
          </View>

          <View style={styles.messagePreview}>
            <Text
              numberOfLines={1}
              style={[
                styles.previewText, 
                hasUnread && styles.unreadText,
                needsHumanAttention && styles.humanAttentionText
              ]}
            >
              {item.lastMessage.direction === 'outbound' && '↑ '}
              {needsHumanAttention ? '👤 Needs human attention' : item.lastMessage.body}
            </Text>

            {aiEnabled && !needsHumanAttention && (
              <View style={styles.aiIndicator}>
                <Text style={styles.aiText}>AI</Text>
              </View>
            )}

            {needsHumanAttention && (
              <View style={styles.humanAttentionIndicator}>
                <Text style={styles.humanAttentionText}>HUMAN</Text>
              </View>
            )}

            {hasUnread && (
              <View style={[
                styles.unreadBadge,
                needsHumanAttention && styles.humanAttentionBadge
              ]}>
                <Text style={styles.unreadCount}>{item.unreadCount}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Simple check for messages in this company
  const hasAnyMessagesInCompany = useMemo(() => {
    if (!messages || !messages.length || !company?.id) {
      return false;
    }
    return messages.some((msg) => msg.company_id === company.id);
  }, [messages, company?.id]);

  if (!company) {
    return (
      <View style={styles.centered}>
        <Text>Please select a company first</Text>
      </View>
    );
  }

  if (
    !initialDataLoaded &&
    (clientsLoading || messagesLoading) &&
    !handlingRealtimeMessage
  ) {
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

      {messagesLoading &&
      !handlingRealtimeMessage &&
      filteredConversations.length === 0 ? (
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
                {searchQuery
                  ? 'No conversations match your search'
                  : !hasAnyMessagesInCompany
                  ? 'No messages in this company yet'
                  : 'No conversations found'}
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
  aiIndicator: {
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
    backgroundColor: 'rgba(200, 200, 200, 0.3)',
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiText: {
    fontSize: 10,
    color: 'rgba(80, 80, 80, 0.7)',
    fontWeight: '600',
  },
  humanAttentionAvatar: {
    backgroundColor: '#e74c3c',
  },
  humanAttentionText: {
    fontWeight: '700',
    color: '#e74c3c',
  },
  humanAttentionIndicator: {
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
    backgroundColor: 'rgba(231, 76, 60, 0.3)',
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  humanAttentionBadge: {
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
});
