import React, {
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
} from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Image,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import {
  Text,
  IconButton,
  useTheme,
  ActivityIndicator,
  Menu,
  Portal,
  Modal,
  Button,
  Surface,
  SegmentedButtons,
} from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useMessageStore, Message } from '../../src/stores/MessageStore';
import {
  useClientStore,
  Client,
  ChatTheme,
} from '../../src/stores/ClientStore';
import { formatDistanceToNow } from 'date-fns';
import { Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Header } from '@react-navigation/elements';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import ChatHeader from './components/ChatHeader';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { useCompanyStore } from '@/stores/CompanyStore';
import { refreshMessagesAfterDelay } from '@/stores/MessageStore';
import { AppState } from 'react-native';
import { Audio } from 'expo-av';

// Message types
type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

interface ChatMessage extends Omit<Message, 'status'> {
  scrollToEnd?: () => void;
  isTemp?: boolean;
  status: MessageStatus;
  from_number?: string;
  to_number?: string;
  metadata?: {
    from?: string;
    to?: string;
  };
}

interface UnknownClient extends Omit<Client, 'chat_theme' | 'unread_count'> {
  chat_theme: ChatTheme;
  unread_count: number;
  created_at: string;
}

interface ColorPreset {
  id: string;
  color: string;
}

interface ColorPresets {
  [key: string]: ColorPreset[];
  headerBackground: ColorPreset[];
  bubbleOutgoing: ColorPreset[];
  bubbleIncoming: ColorPreset[];
  textOutgoing: ColorPreset[];
  textIncoming: ColorPreset[];
  background: ColorPreset[];
}

// Add error type
type ApiError = {
  message: string;
  code?: string;
};

// Add these new interfaces
interface Attachment {
  id: string;
  type: 'image' | 'file';
  url: string;
  filename: string;
  created_at: string;
}

// Keep the MESSAGE_COLORS constant
const MESSAGE_COLORS = {
  outbound: {
    bubble: '#007AFF',
    text: '#FFFFFF',
  },
  inbound: {
    bubble: '#E9E9EB',
    text: '#000000',
  },
};

// Completely disable the showToast function by making it a no-op that doesn't use useToastStore
const showToast = (
  message: string,
  type: 'success' | 'error' | 'info' = 'success'
) => {
  // COMPLETELY DISABLED - don't do anything
  console.log(`DISABLED Toast: ${message}, type: ${type}`);
  // Do not call useToastStore at all
};

// Completely disable the notification function as well
const showNotification = async (client: Client | null, message: string) => {
  if (!client) return;

  try {
    // Attempt to send a system notification through Expo Notifications
    await Notifications.scheduleNotificationAsync({
      content: {
        title: client.name || 'New Message',
        body: message,
        data: { clientId: client.id },
      },
      trigger: null, // Immediately show notification
    });
    console.log('System notification sent for new message');
  } catch (error) {
    // Silent error handling - don't show alerts or toasts
    console.error('Error sending notification:', error);
  }
};

// Default blue theme that will consistently be used for unknown contacts
const DEFAULT_THEME: ChatTheme = {
  headerBackground: '#007AFF',
  bubbleOutgoing: '#007AFF',
  bubbleIncoming: '#E9E9EB',
  textOutgoing: '#FFFFFF',
  textIncoming: '#000000',
  background: '#FFFFFF',
};

function ChatDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const [message, setMessage] = React.useState('');
  const flatListRef = useRef<FlatList<ChatMessage>>(null);
  const {
    messages,
    loading: messagesLoading,
    sendMessage,
    retryMessage,
    loadMoreMessages,
    fetchMessages,
    refreshClientAssociations,
  } = useMessageStore();
  const { clients, updateClient, markConversationAsRead } = useClientStore();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const messageAnimation = useRef(new Animated.Value(0)).current;
  const sendingMessages = useRef(new Set()).current;
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [editingColor, setEditingColor] = useState<keyof ChatTheme | null>(
    null
  );
  const [tempTheme, setTempTheme] = useState<ChatTheme | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const incomingAnimation = useRef(new Animated.Value(0)).current;
  const initialScrollDone = useRef(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ChatMessage[]>([]);
  const [mutedClients, setMutedClients] = useState<Set<string>>(new Set());
  const messageRefs = useRef<{ [key: string]: any }>({});
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [showAttachmentViewer, setShowAttachmentViewer] = useState(false);
  const [selectedAttachmentType, setSelectedAttachmentType] = useState<
    'image' | 'file' | null
  >(null);
  const [showImageViewer, setShowImageViewer] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(100);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [lastSentMessage, setLastSentMessage] = useState<any>(null);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const isMarkingAsRead = useRef(false);
  const [handlingSentMessage, setHandlingSentMessage] = useState(false);
  const sentMessageIds = useRef(new Set<string>()).current;
  const [pendingMessageIds, setPendingMessageIds] = useState<Set<string>>(
    new Set()
  );
  const messageIdsMap = useRef(new Map<string, boolean>()).current;

  // Add these refs to prevent infinite log cycles
  const isFocusEffectMounted = useRef(false);
  const focusEffectCounter = useRef(0);
  const canMarkAsRead = useRef(true);

  // Add these refs to track messages we're handling
  const processedMessageIds = useRef(new Set<string>()).current;
  const pendingMessages = useRef(new Map<string, string>()).current; // Maps temp IDs to content
  const isLoadingOlderRef = useRef(false); // Track whether we're loading older messages
  const shouldScrollToBottomRef = useRef(true); // Default to true for initial load

  // Add this state to track if there are new messages not in view
  const [hasNewMessages, setHasNewMessages] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);

  // Add a new ref to track scroll position
  const scrollPositionRef = useRef(0);

  // Add this right after the other refs
  const loadAttemptsRef = useRef(0);
  const lastLoadTimeRef = useRef(0);

  // Move animated values to component scope
  const inputTranslate = useRef(new Animated.Value(0)).current;

  // Add this near the top of the component
  const onEndReachedCalledDuringMomentum = useRef(false);

  // Add this near other refs at the top
  const subscriptionRef = useRef<{ unsubscribe: () => void } | null>(null);

  type ChatClient = Client | UnknownClient;

  const client = useMemo<UnknownClient | null>(() => {
    if (id.startsWith('+')) {
      // Find messages for this phone number
      const phoneMessages = messages.filter((m) => {
        if (!m.direction) return false;
        const fromNumber = String(m.from_number || m.metadata?.from || '');
        const toNumber = String(m.to_number || m.metadata?.to || '');
        return (
          (m.direction === 'inbound' && fromNumber === id) ||
          (m.direction === 'outbound' && toNumber === id)
        );
      });

      if (phoneMessages.length > 0) {
        const companyId = useCompanyStore.getState().company?.id;
        if (!companyId) return null;

        // CRITICAL FIX: For unknown clients, reset all theme colors to default
        // to prevent inheriting from previous client conversations
        MESSAGE_COLORS.outbound.bubble = DEFAULT_THEME.bubbleOutgoing;
        MESSAGE_COLORS.outbound.text = DEFAULT_THEME.textOutgoing;
        MESSAGE_COLORS.inbound.bubble = DEFAULT_THEME.bubbleIncoming;
        MESSAGE_COLORS.inbound.text = DEFAULT_THEME.textIncoming;

        // Create an unknown client object with the phone number
        const unknownClient: UnknownClient = {
          id: id,
          name: id,
          phone: id,
          company_id: companyId,
          status: 'active',
          unread_count: 0,
          created_at: new Date().toISOString(),
          chat_theme: DEFAULT_THEME, // Always use default theme for unknown clients
          preferences: {
            muted: false,
          },
        };
        return unknownClient;
      }
      return null;
    }

    // Otherwise, look for a saved client
    const foundClient = clients.find((c) => {
      const companyId = useCompanyStore.getState().company?.id;
      return c.id === id && c.company_id === companyId;
    });
    if (!foundClient) return null;

    // Initialize MESSAGE_COLORS from stored theme if it exists
    if (foundClient.chat_theme) {
      MESSAGE_COLORS.outbound.bubble = foundClient.chat_theme.bubbleOutgoing;
      MESSAGE_COLORS.outbound.text = foundClient.chat_theme.textOutgoing;
      MESSAGE_COLORS.inbound.bubble = foundClient.chat_theme.bubbleIncoming;
      MESSAGE_COLORS.inbound.text = foundClient.chat_theme.textIncoming;
    }

    const clientWithTheme: UnknownClient = {
      ...foundClient,
      chat_theme: foundClient.chat_theme || DEFAULT_THEME,
      unread_count: foundClient.unread_count || 0,
    };

    return clientWithTheme;
  }, [clients, id, messages]);

  const displayMessages = useMemo(() => {
    const companyId = useCompanyStore.getState().company?.id;
    if (!companyId) return [];

    // Create a Map to ensure unique messages by ID
    const messageMap = new Map<string, ChatMessage>();

    // Check if we're dealing with a phone number
    const isPhoneNumber = typeof id === 'string' && id.startsWith('+');
    
    // Get relevant messages based on whether we have a client ID or phone number
    const relevantMessages = isPhoneNumber
      ? messages.filter((m) => {
          if (m.company_id !== companyId) return false;
          
          // For unknown phone numbers, check the phone numbers in from/to fields
          const fromNumber = String(m.from_number || m.metadata?.from || '');
          const toNumber = String(m.to_number || m.metadata?.to || '');
          
          // For inbound messages: check if the fromNumber matches the phone number
          // For outbound messages: check if the toNumber matches the phone number
          return (m.direction === 'inbound' && fromNumber === id) || 
                 (m.direction === 'outbound' && toNumber === id);
        })
      : messages.filter((m) => m.client_id === id);

    if (relevantMessages.length === 0 && isPhoneNumber) {
      console.log(`No messages found for phone number ${id}. This may be a new conversation.`);
    } else {
      console.log(`Found ${relevantMessages.length} messages for ${isPhoneNumber ? 'phone number' : 'client'} ${id}`);
    }

    // First, add all non-temporary messages (server-confirmed)
    relevantMessages.forEach((msg) => {
      if (!msg.id.startsWith('temp-')) {
        messageMap.set(msg.id, msg as ChatMessage);
      }
    });

    // Then, add temporary messages only if we don't have a server version with the same content
    relevantMessages.forEach((msg) => {
      if (msg.id.startsWith('temp-')) {
        // Check if we have a content-matching server message
        let hasConfirmedVersion = false;

        // Check all server messages to see if any match this temp message
        messageMap.forEach((confirmedMsg) => {
          if (
            confirmedMsg.body === msg.body &&
            confirmedMsg.direction === 'outbound' &&
            // For phone numbers, compare to/from numbers instead of client_id
            (isPhoneNumber 
              ? (confirmedMsg.to_number === id)
              : (confirmedMsg.client_id === msg.client_id))
          ) {
            hasConfirmedVersion = true;
          }
        });

        // Only include this temp message if we don't have a confirmed version
        if (!hasConfirmedVersion) {
          messageMap.set(msg.id, msg as ChatMessage);
        }
      }
    });

    return Array.from(messageMap.values()).sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [messages, id]);

  // Add a useEffect to log the theme when it changes
  useEffect(() => {
    console.log('Client theme:', client?.chat_theme);
  }, [client?.chat_theme]);

  // Handle keyboard
  useEffect(() => {
    const keyboardWillShow = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        // Store current scroll position BEFORE any changes
        const currentScrollPosition = scrollPositionRef.current;
        console.log(
          'Keyboard opening, current scroll position:',
          currentScrollPosition
        );

        // Disable FlatList scrolling IMMEDIATELY to prevent any movement
        if (flatListRef.current) {
          flatListRef.current.recordInteraction();
          flatListRef.current.setNativeProps({
            scrollEnabled: false,
          });
        }

        const height = e.endCoordinates.height;
        setKeyboardHeight(height);

        // CRITICAL FIX: Reset loading flags when keyboard appears
        isLoadingOlderRef.current = false;
        setLoadingOlderMessages(false);
        setHasMoreMessages(true);

        // IMPORTANT: Don't restore scroll position in the keyboardWillShow handler
        // as it might interfere with the KeyboardAvoidingView animation
        // We'll instead just ensure we don't scroll automatically
      }
    );

    const keyboardDidShow = Keyboard.addListener('keyboardDidShow', () => {
      // Re-enable scrolling AFTER keyboard is fully shown
      if (flatListRef.current) {
        flatListRef.current.setNativeProps({
          scrollEnabled: true,
        });
      }
    });

    const keyboardWillHide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);

        // Make sure scrolling is enabled when keyboard hides
        if (flatListRef.current) {
          flatListRef.current.setNativeProps({
            scrollEnabled: true,
          });
        }

        // Reset loading flags when keyboard hides too
        isLoadingOlderRef.current = false;
        setLoadingOlderMessages(false);
      }
    );

    return () => {
      keyboardWillShow.remove();
      keyboardDidShow.remove();
      keyboardWillHide.remove();
    };
  }, [isAtBottom]);

  // Update the subscription logic to load messages immediately and in bulk
  useEffect(() => {
    if (!id || !useCompanyStore.getState().company?.id) return;

    // Create subscription only once
    const channelId = `messages_${id}`;
    
    // Check if we're dealing with a phone number
    const isPhoneNumber = typeof id === 'string' && id.startsWith('+');

    console.log(`Setting up message subscription for ${isPhoneNumber ? 'phone number' : 'client'} ${id}`);

    // Immediately load a large batch of messages and try to associate orphaned messages
    (async () => {
      try {
        // First fetch all messages
        await fetchMessages();

        // Try to assign client_id to any orphaned messages
        await useMessageStore.getState().refreshClientAssociations();

        // Then load a very large number of messages
        setHasMoreMessages(true);
        await loadMoreMessages(id, 500);

        // Then load remaining messages in background
        setTimeout(async () => {
          if (!isLoadingOlderRef.current) {
            isLoadingOlderRef.current = true;
            await loadMoreMessages(id, 1000);
            isLoadingOlderRef.current = false;
          }
        }, 1000);
      } catch (error) {
        console.error('Error loading initial messages:', error);
      }
    })();

    let subscription;
    
    if (isPhoneNumber) {
      // For phone numbers, we need to create two subscriptions - one for when it's in from_number (inbound)
      // and one for when it's in to_number (outbound)
      console.log(`Creating real-time subscription for phone number ${id}`);
      
      // Get the company information for this context
      const currentCompany = useCompanyStore.getState().company;
      
      subscription = supabase
        .channel(channelId)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `from_number=eq.${id}`,
          },
          async (payload) => handleNewMessage(payload, 'from')
        )
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `to_number=eq.${id}`,
          },
          async (payload) => handleNewMessage(payload, 'to')
        )
        .subscribe();
    } else {
      // For clients, we can use the client_id filter
      subscription = supabase
        .channel(channelId)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `client_id=eq.${id}`,
          },
          async (payload) => handleNewMessage(payload, 'client')
        )
        .subscribe();
    }

    // Helper function to handle new messages from real-time subscription
    const handleNewMessage = async (payload: any, source: 'from' | 'to' | 'client') => {
      if (processedMessageIds.has(payload.new.id)) return;
      
      console.log(`New message from subscription (${source}):`, {
        id: payload.new.id,
        direction: payload.new.direction,
        client_id: payload.new.client_id,
        from: payload.new.from_number,
        to: payload.new.to_number
      });

      // For outbound messages, check if we have a matching temp message
      if (payload.new.direction === 'outbound') {
        // Find any temp message that matches this content
        let matchingTempId: string | null = null;

        pendingMessages.forEach((content, tempId) => {
          if (content === payload.new.body) {
            matchingTempId = tempId;
          }
        });

        if (matchingTempId) {
          console.log('Found matching temp message:', matchingTempId);
          pendingMessages.delete(matchingTempId);

          // Update temp message with real message
          useMessageStore.setState((state) => ({
            messages: state.messages.map((m) =>
              m.id === matchingTempId
                ? { ...payload.new, status: 'delivered' }
                : m
            ),
          }));

          processedMessageIds.add(payload.new.id);
          return;
        }
      }

      // Fetch the latest messages to include this new one
      await fetchMessages();
      
      // If the message was from the other party, show a notification
      if (payload.new.direction === 'inbound') {
        // Show a notification if we're in the background
        if (AppState.currentState !== 'active') {
          showNotification(client, payload.new.body);
        }

        // Play a notification sound even if we're in the foreground
        try {
          const { sound } = await Audio.Sound.createAsync(
            require('../../assets/sounds/message.mp3')
          );
          await sound.playAsync();
          setTimeout(() => {
            sound.unloadAsync().catch(console.error);
          }, 1000);
        } catch (err) {
          console.error('Error playing notification sound:', err);
        }

        // Mark as read immediately since we're in the message view
        markMessagesAsRead();
      }

      // Set new messages flag to show the indicator
      setHasNewMessages(true);
      
      // Add this message ID to processed set
      processedMessageIds.add(payload.new.id);
    };

    // Also listen for messages with null client_id that may be related to this chat
    const phoneNumberSubscription = supabase
      .channel(`phone_${id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: 'client_id=is.null', // Look for messages with null client_id
        },
        async (payload) => {
          if (processedMessageIds.has(payload.new.id)) return;
          
          // Check if this message is for the current phone number conversation
          const isPhoneNumber = id.startsWith('+');
          if (isPhoneNumber) {
            const inboundMatch = payload.new.direction === 'inbound' && payload.new.from_number === id;
            const outboundMatch = payload.new.direction === 'outbound' && payload.new.to_number === id;
            
            if (inboundMatch || outboundMatch) {
              // This null client_id message is for this conversation
              console.log('Found null client_id message for this phone conversation');
              
              // Force update the message store to include this message
              await fetchMessages();
              
              if (scrollPositionRef.current > 5) {
                setHasNewMessages(true);
              }
            }
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
      phoneNumberSubscription.unsubscribe();
    };
  }, [id, fetchMessages, loadMoreMessages]);

  // Update the scroll effect
  useEffect(() => {
    if (client) {
      // Mark conversation as read when opening chat
      useClientStore.getState().markConversationAsRead(id);
    }
  }, [id, client]);

  // Add an effect cleanup and check to prevent infinite markAsRead calls
  useEffect(() => {
    let isMounted = true;
    let hasMarkedAsRead = false;

    // Only mark as read once when the component mounts
    if (!hasMarkedAsRead && isMounted && client?.id) {
      hasMarkedAsRead = true;
      useClientStore.getState().markConversationAsRead(client.id);
    }

    return () => {
      isMounted = false;
    };
  }, [client?.id]); // Make sure this only runs when client changes

  const animateMessage = (content: string) => {
    const newMessage: ChatMessage = {
      id: `temp-${Date.now()}`,
      body: content, // Changed from content to body
      direction: 'outbound',
      status: 'sending',
      created_at: new Date().toISOString(),
      client_id: id,
      company_id: client?.company_id || '',
    };
    sendingMessages.add(newMessage.id);

    // Animate message sending
    Animated.sequence([
      Animated.timing(messageAnimation, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(messageAnimation, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    return newMessage;
  };

  // Update handleSend to refresh messages after sending
  const handleSend = async () => {
    if (!message.trim()) return;

    // Store message content and clear input immediately
    const messageContent = message.trim();
    setMessage('');

    // Create a temporary ID for this message to track it
    const tempId = `temp-${Date.now()}`;

    // Check if id is a phone number (starts with +)
    const isPhoneNumber = id.startsWith('+');
    
    // Get company info from the store
    const companyInfo = useCompanyStore.getState().company;
    
    // Create a temporary message with "sending" status
    const tempMessage: ChatMessage = {
      id: tempId,
      body: messageContent,
      direction: 'outbound',
      status: 'sending',
      created_at: new Date().toISOString(),
      // For phone numbers, set client_id to null; otherwise use the client id
      client_id: isPhoneNumber ? null : id,
      company_id: client?.company_id || '',
      // Add phone number info explicitly
      from_number: client?.company_id ? companyInfo?.twilio_phone_number : undefined,
      to_number: isPhoneNumber ? id : client?.phone,
      // Add a flag for AI status if the chat needs human attention
      metadata: needsHumanAttention ? {
        intent: 'human_response',
        ai_disabled: true,
      } : undefined
    };

    // Add to message store
    useMessageStore.setState((state) => ({
      messages: [tempMessage, ...state.messages] as any,
    }));

    // Track in pendingMessages map
    pendingMessages.set(tempId, messageContent);

    // IMMEDIATELY scroll to bottom - don't wait
    if (flatListRef.current) {
      flatListRef.current.scrollToOffset({ offset: 0, animated: false });
      // Second scroll to ensure it reaches the bottom
      requestAnimationFrame(() => {
        if (flatListRef.current) {
          flatListRef.current.scrollToOffset({ offset: 0, animated: true });
        }
      });
    }

    // Send message and handle response
    try {
      // Use the sendMessage function from MessageStore which handles phone numbers correctly
      const sentMessage = await sendMessage(messageContent, id);
      
      console.log('Message sent successfully:', sentMessage);

      // Update status to sent - both in local state and database
      useMessageStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m.id === tempId 
            ? { 
                ...m, 
                id: (sentMessage && typeof sentMessage === 'object' && 'id' in sentMessage) 
                  ? sentMessage.id 
                  : m.id, 
                status: 'sent'
              } 
            : m
        ) as any,
      }));

      // Update status in database if we have a real message ID
      if (sentMessage && typeof sentMessage === 'object' && 'id' in sentMessage) {
        await supabase
          .from('messages')
          .update({ status: 'sent' })
          .eq('id', sentMessage.id);
  
        // After a short delay, update to delivered if we don't have server confirmation yet
        setTimeout(async () => {
          useMessageStore.setState((state) => ({
            messages: state.messages.map((m) =>
              m.id === tempId || m.id === sentMessage.id
                ? { ...m, id: sentMessage.id, status: 'delivered' as MessageStatus }
                : m
            ),
          }));
  
          // Also update in database
          await supabase
            .from('messages')
            .update({ status: 'delivered' })
            .eq('id', sentMessage.id);
        }, 1000);
      }
      
      // Schedule refresh attempts to catch AI responses
      refreshMessagesAfterDelay(id);
    } catch (error) {
      console.error('Error sending message:', error);
      // Update the temporary message with failed status
      useMessageStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m.id === tempId ? { ...m, status: 'failed' } : m
        ),
      }));

      // IMPORTANT: Save the failed status to the database if it's a real message (not a temp one)
      if (!tempId.startsWith('temp-')) {
        await supabase
          .from('messages')
          .update({
            status: 'failed',
            error:
              error instanceof Error ? error.message : 'Unknown error occurred',
          })
          .eq('id', tempId);
      }
    }
  };

  const chatTheme: ChatTheme = useMemo(
    () => ({
      headerBackground:
        client?.chat_theme?.headerBackground || DEFAULT_THEME.headerBackground,
      bubbleOutgoing:
        client?.chat_theme?.bubbleOutgoing || DEFAULT_THEME.bubbleOutgoing,
      bubbleIncoming:
        client?.chat_theme?.bubbleIncoming || DEFAULT_THEME.bubbleIncoming,
      textOutgoing:
        client?.chat_theme?.textOutgoing || DEFAULT_THEME.textOutgoing,
      textIncoming:
        client?.chat_theme?.textIncoming || DEFAULT_THEME.textIncoming,
      background: client?.chat_theme?.background || DEFAULT_THEME.background,
    }),
    [client?.chat_theme]
  );

  const openColorPicker = (colorType: keyof ChatTheme) => {
    if (!chatTheme) return;
    setTempTheme({ ...chatTheme });
    setEditingColor(colorType);
    setShowColorPicker(true);
  };

  const updateTheme = async (newTheme: ChatTheme) => {
    await updateClient(id, { chat_theme: newTheme });
  };

  const COLOR_PRESETS: ColorPresets = {
    headerBackground: [
      { id: 'blue', color: '#007AFF' },
      { id: 'green', color: '#34C759' },
      { id: 'pink', color: '#FF2D55' },
      { id: 'purple', color: '#5856D6' },
      { id: 'orange', color: '#FF9500' },
    ],
    bubbleOutgoing: [
      { id: 'blue', color: MESSAGE_COLORS.outbound.bubble },
      { id: 'green', color: '#34C759' },
      { id: 'pink', color: '#FF2D55' },
      { id: 'purple', color: '#5856D6' },
      { id: 'orange', color: '#FF9500' },
    ],
    bubbleIncoming: [
      { id: 'gray', color: MESSAGE_COLORS.inbound.bubble },
      { id: 'darkGray', color: '#2C2C2E' },
      { id: 'lightGray', color: '#D1D1D6' },
      { id: 'charcoal', color: '#48484A' },
      { id: 'slate', color: '#636366' },
    ],
    textOutgoing: [
      { id: 'white', color: MESSAGE_COLORS.outbound.text },
      { id: 'black', color: '#000000' },
    ],
    textIncoming: [
      { id: 'black', color: MESSAGE_COLORS.inbound.text },
      { id: 'white', color: '#FFFFFF' },
    ],
    background: [
      { id: 'white', color: '#FFFFFF' },
      { id: 'black', color: '#000000' },
      { id: 'lightGray', color: '#F2F2F7' },
      { id: 'darkGray', color: '#1C1C1E' },
    ],
  };

  // Update the retry handler to update existing messages instead of creating new ones
  const handleRetry = async (failedMessage: ChatMessage) => {
    try {
      // First update the UI status
      useMessageStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m.id === failedMessage.id ? { ...m, status: 'sending' as MessageStatus } : m
        ),
      }));

      // Check if this is a temporary message or a real one
      const isTemp = failedMessage.id.startsWith('temp-');

      if (isTemp) {
        // For temp messages, just call sendMessage normally
        const sentMessage = await sendMessage(failedMessage.body, id);
        
        // Safely update the messages array
        if (sentMessage && typeof sentMessage === 'object') {
          useMessageStore.setState((state) => ({
            messages: state.messages.map((m) =>
              m.id === failedMessage.id
                ? { 
                    ...m, 
                    id: 'id' in sentMessage ? sentMessage.id : m.id,
                    status: 'delivered' as MessageStatus 
                  }
                : m
            ),
          }));
        }
      } else {
        // For real messages with IDs, update instead of creating new
        // First update the message in the database
        const { data, error } = await supabase
          .from('messages')
          .update({
            status: 'sent',
            // Reset any error fields if they exist
            error: null,
            error_code: null,
            error_message: null,
          })
          .eq('id', failedMessage.id)
          .select();

        if (error) throw error;

        // Use existing retryMessage function if available, otherwise manually update
        if (typeof retryMessage === 'function') {
          await retryMessage(failedMessage.id);
        } else {
          // Simulate sending through Twilio again
          const { error: twilioError } = await supabase.functions.invoke(
            'resend-message',
            {
              body: { messageId: failedMessage.id },
            }
          );

          if (twilioError) throw twilioError;

          // Update to delivered status after successful resend
          await supabase
            .from('messages')
            .update({ status: 'delivered' })
            .eq('id', failedMessage.id);

          // Update UI
          useMessageStore.setState((state) => ({
            messages: state.messages.map((m) =>
              m.id === failedMessage.id ? { ...m, status: 'delivered' } : m
            ),
          }));
        }
      }
    } catch (error) {
      console.error('Error retrying message:', error);

      // Revert to failed status in UI
      useMessageStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m.id === failedMessage.id ? { ...m, status: 'failed' } : m
        ),
      }));
    }
  };

  // Move this outside the renderMessage function
  const MessageItem = React.memo(
    ({ item, index }: { item: ChatMessage; index: number }) => {
      const isOutbound = item.direction === 'outbound';
      const isNew = index === displayMessages.length - 1;
      const opacity = useRef(new Animated.Value(1)).current;

      const bubbleColor = isOutbound
        ? MESSAGE_COLORS.outbound.bubble
        : MESSAGE_COLORS.inbound.bubble;
      const textColor = isOutbound
        ? MESSAGE_COLORS.outbound.text
        : MESSAGE_COLORS.inbound.text;

      const animatedStyle = {
        transform: [
          {
            scale: isNew
              ? (isOutbound ? messageAnimation : incomingAnimation).interpolate(
                  {
                    inputRange: [0, 1],
                    outputRange: [0.95, 1],
                  }
                )
              : 1,
          },
        ],
        opacity: isNew
          ? (isOutbound ? messageAnimation : incomingAnimation).interpolate({
              inputRange: [0, 1],
              outputRange: [0.5, 1],
            })
          : 1,
      };

      const flash = useCallback(() => {
        Animated.sequence([
          Animated.timing(opacity, {
            toValue: 0.4,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start();
      }, [opacity]);

      // Store the flash function ref
      useEffect(() => {
        messageRefs.current[item.id] = { flash };
        return () => {
          delete messageRefs.current[item.id];
        };
      }, [item.id, flash]);

      // Determine which status icon to show
      const renderStatusIcon = () => {
        if (!isOutbound) return null; // Only show for outbound messages

        switch (item.status) {
          case 'sending':
            return (
              <MaterialCommunityIcons
                name="clock-outline"
                size={14}
                color="#999"
              />
            );
          case 'sent':
            return (
              <MaterialCommunityIcons name="check" size={14} color="#999" />
            );
          case 'delivered':
            return (
              <MaterialCommunityIcons name="check-all" size={14} color="#999" />
            );
          case 'read':
            return (
              <MaterialCommunityIcons
                name="check-all"
                size={14}
                color="#2196F3"
              />
            );
          case 'failed':
            return (
              <MaterialCommunityIcons
                name="alert-circle"
                size={14}
                color="#F44336"
              />
            );
          default:
            return null;
        }
      };

      return (
        <Animated.View
          style={[
            styles.messageWrapper,
            isOutbound ? styles.sentWrapper : styles.receivedWrapper,
            animatedStyle,
            { opacity },
          ]}
        >
          <View
            style={[
              styles.messageBubble,
              isOutbound ? styles.sentBubble : styles.receivedBubble,
              { backgroundColor: bubbleColor },
            ]}
          >
            <Text style={[styles.messageText, { color: textColor }]}>
              {item.body}
            </Text>
          </View>
          <View style={styles.messageFooter}>
            <Text style={styles.timestamp}>
              {formatDistanceToNow(new Date(item.created_at), {
                addSuffix: true,
              })}
            </Text>
            {renderStatusIcon()}
          </View>
          {item.status === 'failed' && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>Failed to send</Text>
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => handleRetry(item)}
              >
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      );
    }
  );

  // Update the renderMessage function to be more reliable
  const renderMessage = (props: { item: ChatMessage; index: number }) => {
    return <MessageItem {...props} />;
  };

  const handleThemeUpdate = async (color: string) => {
    if (!editingColor || !client || !chatTheme) return;

    const newTheme: ChatTheme = {
      ...chatTheme,
      [editingColor]: color,
    };

    try {
      // Update in database
      await updateClient(id, { chat_theme: newTheme });

      // Update MESSAGE_COLORS to reflect the new theme
      if (editingColor === 'bubbleOutgoing') {
        MESSAGE_COLORS.outbound.bubble = color;
      } else if (editingColor === 'bubbleIncoming') {
        MESSAGE_COLORS.inbound.bubble = color;
      } else if (editingColor === 'textOutgoing') {
        MESSAGE_COLORS.outbound.text = color;
      } else if (editingColor === 'textIncoming') {
        MESSAGE_COLORS.inbound.text = color;
      }

      // Update local client state to persist theme
      useClientStore.setState((state) => ({
        clients: state.clients.map((c) =>
          c.id === id ? { ...c, chat_theme: newTheme } : c
        ),
      }));

      // Force re-render all messages
      useMessageStore.setState((state) => ({
        messages: [...state.messages],
      }));

      setShowColorPicker(false);
    } catch (error) {
      console.error('Failed to update theme:', error);
      // NO alerts or toasts here
    }
  };

  // Update the loadOlderMessages function to properly maintain state
  const loadOlderMessages = useCallback(async () => {
    if (isLoadingOlderRef.current || !id || !hasMoreMessages) return;

    try {
      isLoadingOlderRef.current = true;
      setLoadingOlderMessages(true);

      // Record the current messages length
      const oldMessagesLength = messages.length;
      const currentOffset = scrollPositionRef.current;

      // Load more messages but don't await
      const promise = loadMoreMessages(id, 100);

      // Wait for render cycle to complete before releasing loading state
      setTimeout(async () => {
        await promise;

        // Only update hasMoreMessages if we actually got new messages
        if (messages.length > oldMessagesLength) {
          setHasMoreMessages(true);
        } else {
          setHasMoreMessages(false);
        }

        isLoadingOlderRef.current = false;
        setLoadingOlderMessages(false);
      }, 300);
    } catch (error) {
      console.error('Error loading older messages:', error);
      isLoadingOlderRef.current = false;
      setLoadingOlderMessages(false);
    }
  }, [id, loadMoreMessages, messages.length]);

  // Fix the scrollToBottom function to better prepare for loading older messages after badge use
  const scrollToBottom = (animated = true) => {
    // Only scroll if we have a FlatList ref and messages to show
    if (!flatListRef.current || displayMessages.length === 0) return;

    console.log('Manually scrolling to bottom of chat');

    // Store current scroll position
    const currentPosition = scrollPositionRef.current;

    // CRITICAL: Reset ALL loading-related state immediately
    isLoadingOlderRef.current = false;
    setLoadingOlderMessages(false);
    // Important - force hasMoreMessages to true to enable loading again
    setHasMoreMessages(true);
    // Reset load attempts counter
    loadAttemptsRef.current = 0;

    // Use requestAnimationFrame for more reliable scrolling
    requestAnimationFrame(() => {
      if (flatListRef.current) {
        // Perform the scroll
        flatListRef.current.scrollToOffset({
          offset: 0,
          animated,
        });

        // Clear new messages indicator
        setHasNewMessages(false);
        setIsAtBottom(true);

        // Add a secondary reset after scrolling completes
        setTimeout(() => {
          console.log('Reset loading flags after scrollToBottom complete');
          isLoadingOlderRef.current = false;
          setLoadingOlderMessages(false);
          setHasMoreMessages(true);
        }, 300);
      }
    });
  };

  // Add a special handler in handleScroll to detect a recent badge click
  const handleScroll = (event: any) => {
    // Store the scroll position immediately to prevent any lag
    scrollPositionRef.current = event.nativeEvent.contentOffset.y;

    // Near bottom detection (for inverted list, small number = near bottom)
    const bottomThreshold = 5;
    const isNearBottom = scrollPositionRef.current < bottomThreshold;

    // Check if we just came from bottom (likely after badge click)
    const justScrolledFromBottom = isAtBottom && scrollPositionRef.current > 50;
    if (justScrolledFromBottom) {
      console.log(
        'Just scrolled away from bottom after being at bottom - resetting loading state'
      );
      isLoadingOlderRef.current = false;
      setLoadingOlderMessages(false);
      setHasMoreMessages(true);
    }

    // CRITICAL: Always reset loading flags on any scroll event
    // This ensures we can load older messages after any user interaction
    isLoadingOlderRef.current = false;
    setLoadingOlderMessages(false);

    // Rest of function remains the same...
  };

  // Add the toggleMute function back
  const toggleMute = async () => {
    if (!client) return;

    try {
      const newMutedState = !(client.preferences?.muted || false);
      const newMutedClients = new Set(mutedClients);

      if (newMutedState) {
        newMutedClients.add(client.id);
      } else {
        newMutedClients.delete(client.id);
      }

      setMutedClients(newMutedClients);

      // Create a proper preferences object
      const preferences = {
        muted: newMutedState,
        ...(client.preferences || {}), // Spread existing preferences if any
      };

      // Update client in store with full client object
      updateClient(id, {
        ...client,
        preferences: preferences,
      });

      // Update in database with proper error handling
      const { error } = await supabase
        .from('clients')
        .update({ preferences })
        .eq('id', client.id);

      if (error) {
        console.error('Error saving mute preference:', error);
        // NO alerts or toasts
      } else {
        console.log('Client mute preferences saved to database');
        // NO alerts or toasts for success either
      }
    } catch (error) {
      console.error('Error toggling mute:', error);
      // NO alerts or toasts
    }
  };

  // Also completely disable the markMessagesAsRead function's error handling
  const markMessagesAsRead = useCallback(async () => {
    // Skip if already marking as read or no client
    if (!id || isMarkingAsRead.current) return;

    // Skip if we're not allowed to mark as read right now
    if (!canMarkAsRead.current) return;

    try {
      // Set the flag to prevent recursive calls
      isMarkingAsRead.current = true;

      console.log('Marking messages as read for client or phone:', id);

      // Determine if this is a phone number or client ID
      const isPhoneNumber = typeof id === 'string' && id.startsWith('+');
      
      // For phone numbers, query by from_number (for inbound messages)
      if (isPhoneNumber) {
        // First update messages in database
        const { error: updateError } = await supabase
          .from('messages')
          .update({ read_at: new Date().toISOString() })
          .eq('from_number', id)
          .eq('direction', 'inbound')
          .is('read_at', null);

        if (updateError) {
          console.error('Error updating message read status for phone number:', updateError);
          return;
        }
      } 
      // For client IDs, query by client_id
      else {
        // First update messages in database
        const { error: updateError } = await supabase
          .from('messages')
          .update({ read_at: new Date().toISOString() })
          .eq('client_id', id)
          .eq('direction', 'inbound')
          .is('read_at', null);

        if (updateError) {
          console.error('Error updating message read status for client:', updateError);
          return;
        }

        // Then reset the client's unread count
        const { error: clientError } = await supabase
          .from('clients')
          .update({ unread_count: 0 })
          .eq('id', id);

        if (clientError) {
          console.error('Error updating client unread count:', clientError);
        }

        // Update client locally
        if (client) {
          updateClient(id, {
            ...client,
            unread_count: 0,
          });
        }
      }

      // Also update any messages in local state
      useMessageStore.setState(state => ({
        messages: state.messages.map(msg => {
          if (isPhoneNumber) {
            // For phone numbers, mark messages with matching from_number
            if (msg.direction === 'inbound' && msg.from_number === id && !msg.read_at) {
              return { ...msg, read_at: new Date().toISOString() };
            }
          } else {
            // For client IDs, mark messages with matching client_id
            if (msg.direction === 'inbound' && msg.client_id === id && !msg.read_at) {
              return { ...msg, read_at: new Date().toISOString() };
            }
          }
          return msg;
        })
      }));
    } catch (error) {
      console.error('Error in markMessagesAsRead:', error);
      // Silent error handling, no alerts or toasts
    } finally {
      // Clear the flag
      isMarkingAsRead.current = false;

      // Prevent marking as read again for a short time
      canMarkAsRead.current = false;
      setTimeout(() => {
        canMarkAsRead.current = true;
      }, 2000); // 2 second cooldown
    }
  }, [id, client, updateClient]);

  // Fix useFocusEffect to prevent running multiple times and re-fetching messages
  useFocusEffect(
    useCallback(() => {
      if (!id) return;

      console.log('Chat screen focused for:', id);
      
      // Mark all messages as read when the chat is focused
      markMessagesAsRead();

      return () => {
        // Cleanup when unfocused
      };
    }, [id, markMessagesAsRead])
  );

  // Fix the fetchClientData function to use updateClient properly
  useEffect(() => {
    const fetchClientData = async () => {
      if (!id) return;

      try {
        // Check if id is a phone number (starts with +)
        const isPhoneNumber = typeof id === 'string' && id.startsWith('+');
        
        // Get company info from the store
        const companyInfo = useCompanyStore.getState().company;
        
        if (isPhoneNumber) {
          // For phone numbers, we need to check if a client exists with this phone
          const { data: clientByPhone, error: phoneError } = await supabase
            .from('clients')
            .select('*')
            .eq('phone', id)
            .eq('company_id', companyInfo?.id || '')
            .single();
          
          if (phoneError && phoneError.code !== 'PGRST116') {
            // PGRST116 is "No rows returned" - expected for unknown numbers
            console.error('Error fetching client by phone:', phoneError);
          }
          
          if (clientByPhone) {
            // Found a client with this phone number, use that
            console.log('Found client with phone number:', id);
            updateClient(clientByPhone.id, clientByPhone);
          } else {
            // Use the phone number as an unknown client
            console.log('Creating unknown client for phone number:', id);
            
            // CRITICAL FIX: For unknown clients, reset all theme colors to default
            // to prevent inheriting from previous client conversations
            MESSAGE_COLORS.outbound.bubble = DEFAULT_THEME.bubbleOutgoing || '#007AFF';
            MESSAGE_COLORS.outbound.text = DEFAULT_THEME.textOutgoing || '#FFFFFF';
            MESSAGE_COLORS.inbound.bubble = DEFAULT_THEME.bubbleIncoming || '#E9E9EB';
            MESSAGE_COLORS.inbound.text = DEFAULT_THEME.textIncoming || '#000000';

            // Create an unknown client object with the phone number
            const unknownClient: UnknownClient = {
              id: id, // Use the phone number as the ID
              name: id, // Use the phone number as the name
              phone: id,
              status: 'active',
              company_id: companyInfo?.id || '',
              created_at: new Date().toISOString(),
              chat_theme: DEFAULT_THEME,
              unread_count: 0,
              preferences: { muted: false }
            };
            
            // Update the client state with this unknown client
            if (typeof client === 'undefined') {
              useClientStore.getState().setClient(unknownClient);
            }
          }
          
          return;
        }
        
        // Normal client lookup by ID
        const clientResponse = await supabase
          .from('clients')
          .select('*')
          .eq('id', id)
          .single();

        // Check for errors
        if (clientResponse.error) {
          console.error('Error fetching client data:', clientResponse.error);
          return;
        }

        if (clientResponse.data) {
          // Use updateClient to update global state - not setClient
          updateClient(id, clientResponse.data);
        }
      } catch (error) {
        console.error('Error fetching client:', error);
      }
    };

    if (!client) {
      fetchClientData();
    }
  }, [id, client, updateClient]);

  // Add a reset timer that periodically resets loading flags
  useEffect(() => {
    // Create a periodic timer that resets loading flags every few seconds
    // This ensures we can never get permanently stuck in a loading state
    const resetInterval = setInterval(() => {
      if (isLoadingOlderRef.current || loadingOlderMessages) {
        console.log('Periodic reset of stuck loading flags');
        isLoadingOlderRef.current = false;
        setLoadingOlderMessages(false);
      }
    }, 5000);

    return () => {
      clearInterval(resetInterval);
    };
  }, []);

  // Always reset the message colors to default for unknown clients
  useEffect(() => {
    if (client?.id && client.id.startsWith('+')) {
      // For unknown clients, reset to default colors
      MESSAGE_COLORS.outbound.bubble = DEFAULT_THEME.bubbleOutgoing || '#007AFF';
      MESSAGE_COLORS.outbound.text = DEFAULT_THEME.textOutgoing || '#FFFFFF';
      MESSAGE_COLORS.inbound.bubble = DEFAULT_THEME.bubbleIncoming || '#E9E9EB';
      MESSAGE_COLORS.inbound.text = DEFAULT_THEME.textIncoming || '#000000';
    } else if (client?.chat_theme) {
      // For known clients, use their theme
      MESSAGE_COLORS.outbound.bubble = client.chat_theme.bubbleOutgoing || '#007AFF';
      MESSAGE_COLORS.outbound.text = client.chat_theme.textOutgoing || '#FFFFFF';
      MESSAGE_COLORS.inbound.bubble = client.chat_theme.bubbleIncoming || '#E9E9EB';
      MESSAGE_COLORS.inbound.text = client.chat_theme.textIncoming || '#000000';
    }
  }, [client]);

  // Add right before the return statement in ChatDetailScreen function
  const phoneNumber = useMemo(() => {
    if (client?.phone) return client.phone;
    // If the id is a phone number (starts with +)
    if (typeof id === 'string' && id.startsWith('+')) return id;
    return '';
  }, [client, id]);

  // Add state for human attention tracking
  const [needsHumanAttention, setNeedsHumanAttention] = useState(false);
  const [aiDisabled, setAiDisabled] = useState(false);

  // Function to check if conversation needs human attention
  const checkNeedsHumanAttention = (messages: ChatMessage[]): boolean => {
    // Sort messages by creation time (newest first)
    const sortedMessages = [...messages].sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    
    // Check if any message has the needs_human flag
    for (const msg of sortedMessages) {
      if ('needs_human' in msg && msg.needs_human) return true;
      
      // Check metadata for needs_human_attention flag
      if (msg.metadata && 
          ((msg.metadata.needs_human_attention === true) || 
           (msg.metadata.intent === 'needs_human'))) {
        return true;
      }
    }
    
    return false;
  };

  // Function to clear human attention status
  const clearHumanAttentionStatus = async () => {
    // Only for real clients, not phone numbers
    if (!client || client.id.startsWith('+')) {
      showToast('Cannot update unknown client', 'error');
      return;
    }

    try {
      // Update client preferences to re-enable AI
      const updatedPreferences = {
        ...client.preferences,
        aiAutoResponseEnabled: true
      };

      // Update client in database
      await supabase
        .from('clients')
        .update({
          preferences: updatedPreferences
        })
        .eq('id', client.id);

      // Update client in store
      updateClient(client.id, {
        ...client,
        preferences: updatedPreferences
      });

      setAiDisabled(false);
      setNeedsHumanAttention(false);
      showToast('AI responses re-enabled', 'success');
    } catch (error) {
      console.error('Error clearing human attention status:', error);
      showToast('Failed to update client preferences', 'error');
    }
  };

  // Human Attention Banner Component
  const HumanAttentionBanner = () => {
    if (!needsHumanAttention) return null;
    
    return (
      <View style={[styles.humanAttentionBanner, { backgroundColor: '#e74c3c' }]}>
        <Text style={styles.humanAttentionText}>
          👤 Human attention required - AI responses disabled
        </Text>
        <TouchableOpacity
          style={styles.humanAttentionButton}
          onPress={clearHumanAttentionStatus}
        >
          <Text style={styles.humanAttentionButtonText}>Re-enable AI</Text>
        </TouchableOpacity>
      </View>
    );
  };

  // Update display messages to check for human attention
  useEffect(() => {
    if (displayMessages && displayMessages.length > 0) {
      const needsAttention = checkNeedsHumanAttention(displayMessages);
      setNeedsHumanAttention(needsAttention);
      setAiDisabled(needsAttention);
    }
  }, [displayMessages]);

  // Update styles for the HumanAttentionBanner
  const styles = StyleSheet.create({
    // ...existing styles,
    humanAttentionBanner: {
      padding: 10,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      width: '100%',
      zIndex: 100,
    },
    humanAttentionText: {
      color: 'white',
      fontWeight: 'bold',
      flex: 1,
    },
    humanAttentionButton: {
      backgroundColor: 'white',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 5,
      marginLeft: 8,
    },
    humanAttentionButtonText: {
      color: '#e74c3c',
      fontWeight: 'bold',
    },
  });

  // Just render the chat component directly without the loading check
  return (
    <View style={styles.container}>
      <ChatHeader
        client={
          client
            ? {
                id: client.id,
                name: client.name || client.phone,
                phone: client.phone,
                status: 'active', // Explicitly set status
                company_id: client.company_id,
                created_at: client.created_at,
                chat_theme: client.chat_theme,
                preferences: client.preferences || {},
                unread_count: client.unread_count || 0,
              }
            : null
        }
        chatTheme={chatTheme}
        onOpenColorPicker={openColorPicker}
        toggleMute={toggleMute}
      />
      {needsHumanAttention && (
        <View style={[styles.humanAttentionBanner, { backgroundColor: '#e74c3c' }]}>
          <Text style={styles.humanAttentionText}>
            👤 Human attention required - AI responses disabled
          </Text>
          <TouchableOpacity
            style={styles.humanAttentionButton}
            onPress={clearHumanAttentionStatus}
          >
            <Text style={styles.humanAttentionButtonText}>Re-enable AI</Text>
          </TouchableOpacity>
        </View>
      )}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
      >
        <View
          style={[
            styles.content,
            { backgroundColor: chatTheme.background, flex: 1 },
          ]}
        >
          <FlatList
            ref={flatListRef}
            data={displayMessages}
            keyExtractor={(item: ChatMessage) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.messagesContainer}
            inverted={true}
            maintainVisibleContentPosition={{
              minIndexForVisible: 0,
              autoscrollToTopThreshold: 0,
            }}
            onEndReached={() => {
              if (!isLoadingOlderRef.current && hasMoreMessages) {
                loadOlderMessages();
              }
            }}
            onEndReachedThreshold={0.2}
            removeClippedSubviews={false}
            maxToRenderPerBatch={20}
            windowSize={21}
            initialNumToRender={50}
            onScroll={(e) => {
              scrollPositionRef.current = e.nativeEvent.contentOffset.y;
            }}
            scrollEventThrottle={16}
            ListFooterComponent={
              loadingOlderMessages ? (
                <View style={styles.loadMoreContainer}>
                  <ActivityIndicator
                    color={client?.chat_theme?.bubbleOutgoing || '#007AFF'}
                    size="small"
                  />
                </View>
              ) : null
            }
          />

          {/* Instagram-style New Message indicator - position absolute and moved outside FlatList's parent container */}
          <View pointerEvents="box-none" style={styles.badgeContainer}>
            {hasNewMessages && (
              <TouchableOpacity
                style={[
                  styles.newMessageIndicator,
                  {
                    backgroundColor:
                      client?.chat_theme?.bubbleOutgoing || '#007AFF',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 3 },
                    shadowOpacity: 0.7,
                    shadowRadius: 8,
                    elevation: 10,
                    paddingVertical: 6,
                    paddingHorizontal: 12,
                    borderRadius: 15,
                    borderWidth: 0,
                  },
                ]}
                onPress={() => {
                  console.log(
                    'New message indicator pressed - scrolling to bottom'
                  );
                  // MOST CRITICAL FIX: Reset absolutely ALL loading state
                  isLoadingOlderRef.current = false;
                  setLoadingOlderMessages(false);
                  setHasMoreMessages(true);
                  setIsLoadingMore(false);
                  loadAttemptsRef.current = 0;

                  // Force update state to make sure changes take effect immediately
                  requestAnimationFrame(() => {
                    // Then scroll to bottom
                    scrollToBottom(true);

                    // Add an aggressive cleanup AFTER scrolling
                    setTimeout(() => {
                      console.log('Aggressive reset after badge click');
                      isLoadingOlderRef.current = false;
                      setLoadingOlderMessages(false);
                      setHasMoreMessages(true);

                      // IMPORTANT NEW ADDITIONS:
                      // This essentially mimics what happens when keyboard appears, which user reported fixes the issue
                      if (flatListRef.current) {
                        flatListRef.current.recordInteraction();
                        flatListRef.current.setNativeProps({
                          scrollEnabled: true,
                        });
                      }

                      // Force a content size update to trigger potential onEndReached correctly
                      setTimeout(() => {
                        if (flatListRef.current) {
                          // This helps the FlatList recalculate its metrics
                          flatListRef.current.flashScrollIndicators();
                        }
                      }, 300);
                    }, 500);
                  });
                }}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons
                  name="chevron-down"
                  size={14}
                  color="#FFFFFF"
                />
                <Text
                  style={[
                    styles.newMessageText,
                    {
                      fontSize: 12,
                      fontWeight: '600',
                      marginLeft: 3,
                    },
                  ]}
                >
                  New Messages
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Input bar at bottom */}
        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: '#FFFFFF',
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: -1 },
              shadowOpacity: 0.1,
              shadowRadius: 1,
              elevation: 3,
            },
          ]}
        >
          <View style={styles.inputInnerContainer}>
            <IconButton icon="paperclip" size={24} />
            <TextInput
              style={[styles.input, { maxHeight: 100 }]}
              value={message}
              onChangeText={(text: string) => setMessage(text)}
              placeholder="Message"
              multiline
              onFocus={() => {
                // When text input is focused, make sure loading is possible
                isLoadingOlderRef.current = false;
                setLoadingOlderMessages(false);
                setHasMoreMessages(true);
              }}
            />
            <IconButton
              icon="send"
              size={24}
              onPress={() => {
                console.log('Send button pressed');
                handleSend();
              }}
              disabled={!message.trim()}
            />
          </View>
          {/* Extra padding at the bottom for iPhone notch/home bar */}
          {Platform.OS === 'ios' && <View style={{ height: 5 }} />}
        </View>
      </KeyboardAvoidingView>

      <Portal>
        <Modal
          visible={showColorPicker}
          onDismiss={() => setShowColorPicker(false)}
          contentContainerStyle={styles.modalContent}
        >
          <Text style={styles.modalTitle}>
            Pick {editingColor?.replace(/([A-Z])/g, ' $1').toLowerCase()}
          </Text>
          <View style={styles.colorGrid}>
            {editingColor &&
              COLOR_PRESETS[editingColor]?.map((preset) => (
                <TouchableOpacity
                  key={`${editingColor}-${preset.id}`}
                  onPress={async () => {
                    await handleThemeUpdate(preset.color);
                  }}
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: preset.color },
                    chatTheme[editingColor] === preset.color &&
                      styles.selectedSwatch,
                  ]}
                />
              ))}
          </View>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
    flex: 1,
  },
  messageList: {
    flex: 1,
  },
  messageListContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    padding: 16,
    paddingBottom: 40,
  },
  inputWrapper: {
    backgroundColor: '#F5F5F5',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E0E0E0',
  },
  inputContainer: {
    width: '100%',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#DDDDDD',
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 30 : 8,
  },
  inputInnerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#F0F0F0',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 8,
    fontSize: 16,
    minHeight: 40,
    maxHeight: 100,
  },
  header: {
    elevation: 4,
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 2,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    height: Platform.OS === 'ios' ? 44 : 56,
  },
  headerTextContainer: {
    flex: 1,
    marginHorizontal: 12,
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    marginTop: 2,
    textAlign: 'center',
  },
  messageWrapper: {
    marginVertical: 4,
    maxWidth: '80%',
    transform: [{ scale: 1 }], // Enable hardware acceleration
  },
  sentWrapper: {
    alignSelf: 'flex-end',
    marginLeft: '15%',
  },
  receivedWrapper: {
    alignSelf: 'flex-start',
    marginRight: '15%',
  },
  messageBubble: {
    borderRadius: 20,
    padding: 12,
    maxWidth: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 2,
  },
  sentBubble: {
    borderBottomRightRadius: 4,
  },
  receivedBubble: {
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
    paddingRight: 4,
  },
  statusIcon: {
    marginLeft: 4,
    opacity: 0.7,
  },
  timestamp: {
    fontSize: 11,
    opacity: 0.5,
    marginRight: 4,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusIndicator: {
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    padding: 16,
  },
  colorSwatch: {
    width: 48,
    height: 48,
    borderRadius: 24,
    margin: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  selectedSwatch: {
    borderWidth: 3,
    borderColor: '#007AFF',
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 8,
    maxHeight: '80%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  errorContainer: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 12,
    marginRight: 8,
  },
  retryButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  addClientButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    justifyContent: 'center',
  },
  addClientLabel: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  backButton: {
    padding: 8,
  },
  iconButton: {
    margin: 0,
    padding: 0,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  menuButton: {
    padding: 8,
  },
  colorMenu: {
    minWidth: 200,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  headerButton: {
    margin: 0,
    padding: 8,
  },
  headerButtonContainer: {
    paddingHorizontal: 8,
  },
  headerCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenterContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginRight: 8,
  },
  addButtonLabel: {
    color: '#fff',
    fontSize: 14,
  },
  profileModal: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 8,
    maxHeight: '80%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  profileImageContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 10,
    overflow: 'hidden',
  },
  profileImagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E0E0E0',
  },
  profileImageInitial: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  profileName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  profilePhone: {
    fontSize: 14,
    color: 'rgba(0, 0, 0, 0.5)',
  },
  profileActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  profileAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  themeSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  colorPreview: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginLeft: 10,
  },
  messagePreview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  attachmentsSection: {
    marginTop: 20,
  },
  searchModal: {
    backgroundColor: 'white',
    margin: 0,
    flex: 1,
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  searchInput: {
    flex: 1,
    height: 40,
    marginLeft: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 20,
    paddingHorizontal: 16,
  },
  searchResult: {
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E0E0E0',
  },
  searchResultText: {
    fontSize: 16,
    marginBottom: 4,
  },
  searchResultTime: {
    fontSize: 12,
    color: '#666',
  },
  noResults: {
    padding: 16,
    alignItems: 'center',
  },
  highlightedMessage: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
  },
  muteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
  },
  muteButtonText: {
    marginLeft: 8,
    fontSize: 16,
  },
  attachmentTypes: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  attachmentType: {
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
    width: '45%',
  },
  attachmentCount: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  profileModalScroll: {
    maxHeight: '80%',
  },
  divider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 15,
  },
  attachmentViewer: {
    backgroundColor: 'white',
    margin: 0,
    flex: 1,
  },
  attachmentViewerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  attachmentViewerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  imageAttachment: {
    flex: 1 / 3,
    aspectRatio: 1,
    padding: 1,
  },
  attachmentThumbnail: {
    flex: 1,
    borderRadius: 4,
  },
  fileAttachment: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E0E0E0',
  },
  fileInfo: {
    flex: 1,
    marginLeft: 12,
  },
  fileName: {
    fontSize: 16,
    marginBottom: 4,
  },
  fileDate: {
    fontSize: 12,
    color: '#666',
  },
  emptyAttachments: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  imageViewerModal: {
    margin: 0,
    backgroundColor: 'black',
  },
  imageViewerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  imageViewerTitle: {
    color: 'white',
    fontSize: 16,
  },
  imageViewerItem: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  },
  messagesContainer: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    padding: 16,
    paddingBottom: 40,
  },
  loadMoreContainer: {
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  loadMoreButton: {
    backgroundColor: '#F0F0F0',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#555',
  },
  badgeContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    zIndex: 1000,
    pointerEvents: 'box-none',
    justifyContent: 'center',
    alignItems: 'center',
  },
  newMessageIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 5,
    elevation: 10,
  },
  newMessageText: {
    color: '#FFFFFF',
    fontWeight: '500',
    fontSize: 12,
  },
  humanAttentionBanner: {
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    zIndex: 100,
  },
  humanAttentionText: {
    color: 'white',
    fontWeight: 'bold',
    flex: 1,
  },
  humanAttentionButton: {
    backgroundColor: 'white',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
    marginLeft: 8,
  },
  humanAttentionButtonText: {
    color: '#e74c3c',
    fontWeight: 'bold',
  },
});

export default function Page() {
  return <ChatDetailScreen />;
}
