import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, FlatList, TextInput, KeyboardAvoidingView, Platform, Animated, Image, Dimensions, TouchableOpacity } from 'react-native';
import { Text, IconButton, useTheme, ActivityIndicator, Menu, Portal, Modal, Button, Surface, SegmentedButtons } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useMessageStore, Message } from '../../src/stores/MessageStore';
import { useClientStore, Client, ChatTheme } from '../../src/stores/ClientStore';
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
const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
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

function ChatDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const [message, setMessage] = React.useState('');
  const flatListRef = useRef<FlatList<ChatMessage>>(null);
  const { messages, loading: messagesLoading, sendMessage, retryMessage, loadMoreMessages, fetchMessages } = useMessageStore();
  const { clients, updateClient, markConversationAsRead } = useClientStore();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const messageAnimation = useRef(new Animated.Value(0)).current;
  const sendingMessages = useRef(new Set()).current;
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [editingColor, setEditingColor] = useState<keyof ChatTheme | null>(null);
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
  const [selectedAttachmentType, setSelectedAttachmentType] = useState<'image' | 'file' | null>(null);
  const [showImageViewer, setShowImageViewer] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [lastSentMessage, setLastSentMessage] = useState<any>(null);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const isMarkingAsRead = useRef(false);
  const [handlingSentMessage, setHandlingSentMessage] = useState(false);
  const sentMessageIds = useRef(new Set<string>()).current;
  const [pendingMessageIds, setPendingMessageIds] = useState<Set<string>>(new Set());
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

  type ChatClient = Client | UnknownClient;

  const client = useMemo<UnknownClient | null>(() => {
    const defaultTheme: ChatTheme = {
      headerBackground: '#007AFF',
      bubbleOutgoing: '#007AFF',
      bubbleIncoming: '#E9E9EB',
      textOutgoing: '#FFFFFF',
      textIncoming: '#000000',
      background: '#FFFFFF'
    };

    // If id is a phone number (starts with +), treat as unknown client
    if (id.startsWith('+')) {
      // Find messages for this phone number
      const phoneMessages = messages.filter(m => {
        if (!m.direction) return false;
        const fromNumber = String(m.from_number || m.metadata?.from || '');
        const toNumber = String(m.to_number || m.metadata?.to || '');
        return (m.direction === 'inbound' && fromNumber === id) || 
               (m.direction === 'outbound' && toNumber === id);
      });

      if (phoneMessages.length > 0) {
        const companyId = useCompanyStore.getState().company?.id;
        if (!companyId) return null;

        // Create an unknown client object with the phone number
        const unknownClient: UnknownClient = {
          id: id,
          name: id,
          phone: id,
          company_id: companyId,
          status: 'active',
          unread_count: 0,
          created_at: new Date().toISOString(),
          chat_theme: defaultTheme,
          preferences: {
            muted: false
          }
        };
        return unknownClient;
      }
      return null;
    }

    // Otherwise, look for a saved client
    const foundClient = clients.find(c => {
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
      chat_theme: foundClient.chat_theme || defaultTheme,
      unread_count: foundClient.unread_count || 0
    };

    return clientWithTheme;
  }, [clients, id, messages]);

  const displayMessages = useMemo(() => {
    const companyId = useCompanyStore.getState().company?.id;
    if (!companyId) return [];

    // For unsaved clients (phone numbers)
    if (id.startsWith('+')) {
      return messages.filter(m => {
        // Check company ID first
        if (m.company_id !== companyId) return false;

        // Get the numbers from the message, with proper type handling
        const twilioNumber = m.direction === 'inbound' 
          ? String(m.to_number || m.metadata?.to || '')
          : String(m.from_number || m.metadata?.from || '');
        
        const clientNumber = m.direction === 'inbound'
          ? String(m.from_number || m.metadata?.from || '')
          : String(m.to_number || m.metadata?.to || '');

        // Match either the Twilio number or the client number
        return clientNumber === id || twilioNumber === id;
      }).sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }

    // For saved clients, use client_id as before
    const clientMessages = messages.filter(m => m.client_id === id);
    
    // Create a map to track unique messages
    const messageMap = new Map<string, ChatMessage>();
    
    // Process server-confirmed messages
    clientMessages.forEach(message => {
      if (!message.id.startsWith('temp-')) {
        messageMap.set(message.id, message);
      }
    });
    
    // Add temporary messages only if no server version exists
    clientMessages.forEach(message => {
      if (message.id.startsWith('temp-')) {
        let hasConfirmedVersion = false;
        messageMap.forEach((confirmedMsg) => {
          if (confirmedMsg.body === message.body && 
              confirmedMsg.direction === 'outbound' &&
              confirmedMsg.client_id === message.client_id) {
            hasConfirmedVersion = true;
          }
        });
        if (!hasConfirmedVersion) {
          messageMap.set(message.id, message);
        }
      }
    });
    
    return Array.from(messageMap.values()).sort((a, b) => 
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
        console.log('Keyboard opening, current scroll position:', currentScrollPosition);
        
        // Disable FlatList scrolling IMMEDIATELY to prevent any movement
        if (flatListRef.current) {
          flatListRef.current.recordInteraction();
          flatListRef.current.setNativeProps({
            scrollEnabled: false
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
    
    const keyboardDidShow = Keyboard.addListener(
      'keyboardDidShow',
      () => {
        // Re-enable scrolling AFTER keyboard is fully shown
        if (flatListRef.current) {
          flatListRef.current.setNativeProps({
            scrollEnabled: true
          });
        }
      }
    );
    
    const keyboardWillHide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
        
        // Make sure scrolling is enabled when keyboard hides
        if (flatListRef.current) {
          flatListRef.current.setNativeProps({
            scrollEnabled: true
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

  // Modify the useEffect for real-time subscription to NEVER auto-scroll and to NEVER show toasts/alerts
  const initialMessagesFetchedRef = useRef(false);

  useEffect(() => {
    if (initialMessagesFetchedRef.current) return;
    
    console.log('Setting up message subscription for chat');
    initialMessagesFetchedRef.current = true;
    
    // First fetch messages silently and handle any errors quietly
    fetchMessages().catch(err => {
      console.error('Error fetching messages:', err);
      // No alerts or toasts here
    });
    
    // Store the original scroll position
    let lastScrollPosition = 0;
    
    const messageSubscription = supabase
      .channel(`messages_${id}_${Date.now()}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public', 
        table: 'messages',
        filter: `client_id=eq.${id}`,
      }, async (payload) => {
        console.log('Message change received:', payload.new.id);
        
        try {
          if (processedMessageIds.has(payload.new.id)) {
            console.log('Message already processed, skipping:', payload.new.id);
            return;
          }
          
          // ABSOLUTELY CRITICAL: Store the current scroll position BEFORE any updates
          lastScrollPosition = scrollPositionRef.current;
          console.log('Capturing scroll position before updates:', lastScrollPosition);
          
          // Freeze FlatList - prevent ANY scroll behavior
          if (flatListRef.current) {
            // Force interaction recording to prevent automatic scrolling
            flatListRef.current.recordInteraction();
            // Disable any auto-scrolling behaviors
            flatListRef.current.setNativeProps({
              scrollEnabled: false
            });
          }
          
          // CRITICAL: BLOCK ALL AUTO-SCROLLING - set flags aggressively
          shouldScrollToBottomRef.current = false;
          
          // IMPORTANT: CRITICAL FIX - Always reset loading flags after receiving any message
          // This ensures we can always load older messages after receiving new messages
          isLoadingOlderRef.current = false;
          setLoadingOlderMessages(false);
          
          // Process the message update
          processedMessageIds.add(payload.new.id);
          
          const currentlyAtBottom = scrollPositionRef.current < 5;
          
          if (payload.new.direction === 'outbound') {
            // Process outbound message (existing code)
            let matchingTempId: string | null = null;
            pendingMessages.forEach((content, tempId) => {
              if (content === payload.new.body) {
                matchingTempId = tempId;
              }
            });
            
            if (matchingTempId) {
              // Replace temp message
              useMessageStore.setState(state => {
                const updatedMessages = state.messages.map(m => 
                  m.id === matchingTempId 
                    ? { ...payload.new, status: 'delivered' as MessageStatus } 
                    : m
                );
                return { messages: updatedMessages };
              });
              pendingMessages.delete(matchingTempId);
            } else {
              // Add new outbound message to store
              useMessageStore.setState(state => ({
                messages: [
                  { ...payload.new, status: 'delivered' as MessageStatus },
                  ...state.messages
                ]
              }));
              
              // Show new message indicator for unexpected outbound messages
              if (!currentlyAtBottom) {
                console.log('Setting hasNewMessages to true for outbound message');
                setHasNewMessages(true);
              }
            }
          } else {
            // Process inbound message (existing code)
            useMessageStore.setState(state => ({
              messages: [
                { ...payload.new, status: 'delivered' as MessageStatus },
                ...state.messages
              ]
            }));
            
            // Show new message indicator if not at bottom
            console.log('Setting hasNewMessages to true for inbound message');
            setHasNewMessages(!currentlyAtBottom);
            
            // Send notification (existing code)
            if (!currentlyAtBottom && client && payload.new.body) {
              try {
                await Notifications.scheduleNotificationAsync({
                  content: {
                    title: client.name || 'New Message',
                    body: payload.new.body,
                    data: { clientId: client.id },
                  },
                  trigger: null,
                });
                console.log('System notification sent');
              } catch (err) {
                console.error('Failed to send notification:', err);
              }
            }
          }
          
          // CRITICAL: Restore scroll position with high precision and multiple safeguards
          setTimeout(() => {
            if (flatListRef.current) {
              // Re-enable scrolling
              flatListRef.current.setNativeProps({
                scrollEnabled: true
              });
              
              console.log('Restoring scroll position to:', lastScrollPosition);
              
              // Force the FlatList to maintain exact scroll position
              flatListRef.current.scrollToOffset({
                offset: lastScrollPosition,
                animated: false
              });
              
              // Record interaction one more time to prevent any automatic scrolling
              flatListRef.current.recordInteraction();
            }
          }, 100);
          
        } catch (err) {
          console.error('Error processing message:', err);
          // Re-enable scrolling in case of error
          if (flatListRef.current) {
            flatListRef.current.setNativeProps({
              scrollEnabled: true
            });
          }
        }
      })
      .subscribe();
    
    return () => {
      messageSubscription.unsubscribe();
      initialMessagesFetchedRef.current = false;
    };
  }, [id, fetchMessages, client]);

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
      body: content,  // Changed from content to body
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

  // Completely disable the handleSend function's error handling and toast/alert behavior
  const handleSend = async () => {
    if (!message.trim()) return;
    
    // Store message content and clear input immediately
    const messageContent = message.trim();
    setMessage('');
    
    // Create a temporary ID for this message to track it
    const tempId = `temp-${Date.now()}`;
    
    // Create a temporary message with "sending" status
    const tempMessage: ChatMessage = {
      id: tempId,
      body: messageContent,
      direction: 'outbound',
      status: 'sending',
      created_at: new Date().toISOString(),
      client_id: id,
      company_id: client?.company_id || '',
    };
    
    // Add to message store - manual approach to avoid any hooks that might cause scrolling
    useMessageStore.setState(state => ({
      messages: [tempMessage, ...state.messages]
    }));
    
    // Track in pendingMessages map
    pendingMessages.set(tempId, messageContent);
    
    // It's okay to scroll when user sends their own message
    setTimeout(() => {
      if (flatListRef.current) {
        scrollToBottom(true);
      }
    }, 100);
    
    // Send message and catch any errors silently
    try {
      await sendMessage(messageContent, id);
    } catch (error) {
      console.error('Error sending message:', error);
      // NO alerts or toasts here - completely silent error handling
    }
  };

  const chatTheme: ChatTheme = useMemo(() => ({
    headerBackground: client?.chat_theme?.headerBackground || '#007AFF',
    bubbleOutgoing: client?.chat_theme?.bubbleOutgoing || '#007AFF',
    bubbleIncoming: client?.chat_theme?.bubbleIncoming || '#E9E9EB',
    textOutgoing: client?.chat_theme?.textOutgoing || '#FFFFFF',
    textIncoming: client?.chat_theme?.textIncoming || '#000000',
    background: client?.chat_theme?.background || '#FFFFFF'
  }), [client?.chat_theme]);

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
      { id: 'orange', color: '#FF9500' }
    ],
    bubbleOutgoing: [
      { id: 'blue', color: MESSAGE_COLORS.outbound.bubble },
      { id: 'green', color: '#34C759' },
      { id: 'pink', color: '#FF2D55' },
      { id: 'purple', color: '#5856D6' },
      { id: 'orange', color: '#FF9500' }
    ],
    bubbleIncoming: [
      { id: 'gray', color: MESSAGE_COLORS.inbound.bubble },
      { id: 'darkGray', color: '#2C2C2E' },
      { id: 'lightGray', color: '#D1D1D6' },
      { id: 'charcoal', color: '#48484A' },
      { id: 'slate', color: '#636366' }
    ],
    textOutgoing: [
      { id: 'white', color: MESSAGE_COLORS.outbound.text },
      { id: 'black', color: '#000000' }
    ],
    textIncoming: [
      { id: 'black', color: MESSAGE_COLORS.inbound.text },
      { id: 'white', color: '#FFFFFF' }
    ],
    background: [
      { id: 'white', color: '#FFFFFF' },
      { id: 'black', color: '#000000' },
      { id: 'lightGray', color: '#F2F2F7' },
      { id: 'darkGray', color: '#1C1C1E' }
    ]
  };

  // Add retry handler
  const handleRetry = async (failedMessage: ChatMessage) => {
    try {
      await sendMessage(failedMessage.body, id);
    } catch (error) {
      console.error('Error retrying message:', error);
    }
  };

  // Move this outside the renderMessage function
  const MessageItem = React.memo(({ item, index }: { item: ChatMessage; index: number }) => {
    const isOutbound = item.direction === 'outbound';
    const isNew = index === displayMessages.length - 1;
    const opacity = useRef(new Animated.Value(1)).current;
    
    const bubbleColor = isOutbound ? MESSAGE_COLORS.outbound.bubble : MESSAGE_COLORS.inbound.bubble;
    const textColor = isOutbound ? MESSAGE_COLORS.outbound.text : MESSAGE_COLORS.inbound.text;
    
    const animatedStyle = {
      transform: [{
        scale: isNew 
          ? (isOutbound ? messageAnimation : incomingAnimation).interpolate({
              inputRange: [0, 1],
              outputRange: [0.95, 1],
            })
          : 1,
      }],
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
      
      switch(item.status) {
        case 'sending':
          return <MaterialCommunityIcons name="clock-outline" size={14} color="#999" />;
        case 'sent':
          return <MaterialCommunityIcons name="check" size={14} color="#999" />;
        case 'delivered':
          return <MaterialCommunityIcons name="check-all" size={14} color="#999" />;
        case 'read':
          return <MaterialCommunityIcons name="check-all" size={14} color="#2196F3" />;
        case 'failed':
          return <MaterialCommunityIcons name="alert-circle" size={14} color="#F44336" />;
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
        <View style={[
          styles.messageBubble,
          isOutbound ? styles.sentBubble : styles.receivedBubble,
          { backgroundColor: bubbleColor },
        ]}>
          <Text style={[
            styles.messageText,
            { color: textColor }
          ]}>
            {item.body}
          </Text>
        </View>
        <View style={styles.messageFooter}>
          <Text style={styles.timestamp}>
            {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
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
  });

  // Update the renderMessage function to be more reliable
  const renderMessage = (props: { item: ChatMessage; index: number }) => {
    return <MessageItem {...props} />;
  };

  const handleThemeUpdate = async (color: string) => {
    if (!editingColor || !client || !chatTheme) return;
    
    const newTheme: ChatTheme = {
      ...chatTheme,
      [editingColor]: color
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
      useClientStore.setState(state => ({
        clients: state.clients.map(c => 
          c.id === id ? { ...c, chat_theme: newTheme } : c
        )
      }));
      
      // Force re-render all messages
      useMessageStore.setState(state => ({
        messages: [...state.messages]
      }));
      
      setShowColorPicker(false);
    } catch (error) {
      console.error('Failed to update theme:', error);
      // NO alerts or toasts here
    }
  };

  // Completely rewrite the loadOlderMessages function with a bulletproof implementation
  const loadOlderMessages = async () => {
    console.log("⚡️ FORCED LOADING OLDER MESSAGES - NO CONDITIONS");
    
    // CRITICAL: FORCE RESET EVERYTHING IMMEDIATELY
    // We're taking the nuclear approach here to guarantee loading works
    isLoadingOlderRef.current = false;
    setLoadingOlderMessages(false);
    setHasMoreMessages(true);
    setIsLoadingMore(false);
    loadAttemptsRef.current = 0;
    
    // Immediately set to loading state
    isLoadingOlderRef.current = true;
    setLoadingOlderMessages(true);
    
    try {
      console.log("🔄 Loading older messages now - UNCONDITIONAL");
      
      // Direct call to loadMoreMessages without any checks
      const hasMore = await loadMoreMessages(id, 10);
      
      console.log("✅ loadMoreMessages completed, hasMore:", hasMore);
      
      // Always treat undefined as true to allow another attempt
      setHasMoreMessages(hasMore !== false);
      
      return true;
    } catch (error) {
      console.error("❌ Error loading older messages:", error);
      // Allow another attempt on error
      setHasMoreMessages(true);
      return false;
    } finally {
      // Always reset loading state
      isLoadingOlderRef.current = false;
      setLoadingOlderMessages(false);
      
      // Extra forceful reset after a delay
      setTimeout(() => {
        console.log("🔄 Final reset of loading flags");
        isLoadingOlderRef.current = false;
        setLoadingOlderMessages(false);
      }, 300);
    }
  };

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
          animated 
        });
        
        // Clear new messages indicator
        setHasNewMessages(false);
        setIsAtBottom(true);
        
        // Add a secondary reset after scrolling completes
        setTimeout(() => {
          console.log("Reset loading flags after scrollToBottom complete");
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
      console.log("Just scrolled away from bottom after being at bottom - resetting loading state");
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
        ...(client.preferences || {}) // Spread existing preferences if any
      };
      
      // Update client in store with full client object
      updateClient(id, { 
        ...client,
        preferences: preferences 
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
    if (!id || !client?.id || isMarkingAsRead.current) return;
    
    // Skip if we're not allowed to mark as read right now
    if (!canMarkAsRead.current) return;
    
    try {
      // Set the flag to prevent recursive calls
      isMarkingAsRead.current = true;
      
      console.log('Marking messages as read for client:', id);
      
      // First update messages in database
      const { error: updateError } = await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .eq('client_id', id)
        .eq('direction', 'inbound')
        .is('read_at', null);
        
      if (updateError) {
        console.error('Error updating message read status:', updateError);
        // No alerts or toasts, just return
        return;
      }
      
      // Then reset the client's unread count
      const { error: clientError } = await supabase
        .from('clients')
        .update({ unread_count: 0 })
        .eq('id', id);
        
      if (clientError) {
        console.error('Error updating client unread count:', clientError);
        // No alerts or toasts here either
      }
      
      // Update client locally
      updateClient(id, { 
        ...client,
        unread_count: 0 
      });
      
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
      if (!id || !client?.id) return;
      
      // Skip if already mounted to prevent multiple executions
      if (isFocusEffectMounted.current) return;
      
      // Mark as mounted
      isFocusEffectMounted.current = true;
      
      // Increment counter to debug multiple instances
      focusEffectCounter.current += 1;
      const instanceId = focusEffectCounter.current;
      
      console.log(`Chat screen focused (instance ${instanceId})`);
      
      // Mark messages as read immediately when chat opens or gets focus
      if ((client?.unread_count ?? 0) > 0) {
        markMessagesAsRead();
      }
      
      // Track the subscription in a ref so we can safely unsubscribe
      let messageStatusSubscription: { unsubscribe: () => void } | null = null;
      
      // Only subscribe if this is the active instance
      if (isFocusEffectMounted.current && instanceId === focusEffectCounter.current) {
        // Set up subscription for message status updates only, not to re-fetch all messages
        messageStatusSubscription = supabase
          .channel(`message_status_${id}_${instanceId}`)
          .on('postgres_changes', {
            event: 'INSERT',
            schema: 'public', 
            table: 'messages',
            filter: `client_id=eq.${id} AND direction=eq.inbound`,
          }, async (payload) => {
            if (!isFocusEffectMounted.current) return;
            
            try {
              console.log('New inbound message received while chat open, marking as read:', payload.new.id);
              
              // Mark new message as read immediately
              const { error } = await supabase
                .from('messages')
                .update({ read_at: new Date().toISOString() })
                .eq('id', payload.new.id);
                
              if (error) {
                console.error('Error marking new message as read:', error);
                // NO alerts or toasts
              }
              
              // Update client locally
              updateClient(id, { 
                ...client,
                unread_count: 0 
              });
            } catch (err) {
              console.error('Error in message status subscription:', err);
              // NO alerts or toasts here
            }
          })
          .subscribe();
      }
      
      return () => {
        // Only clean up if this is the active instance
        if (instanceId === focusEffectCounter.current) {
          console.log(`Chat screen unfocused (instance ${instanceId}), cleaning up`);
          
          // Unsubscribe from real-time updates
          if (messageStatusSubscription) {
            messageStatusSubscription.unsubscribe();
          }
          
          // Reset the mounted flag
          isFocusEffectMounted.current = false;
          
          // One final mark-as-read when navigating away, but only if necessary
          if ((client?.unread_count ?? 0) > 0) {
            markMessagesAsRead();
          }
        }
      };
    }, [id, client?.id, client?.unread_count, markMessagesAsRead, updateClient])
  );

  // Fix the fetchClientData function to use updateClient properly
  useEffect(() => {
    const fetchClientData = async () => {
      if (!id) return;
      
      try {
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
        console.log("Periodic reset of stuck loading flags");
        isLoadingOlderRef.current = false;
        setLoadingOlderMessages(false);
      }
    }, 5000);

    return () => {
      clearInterval(resetInterval);
    };
  }, []);

  // Just render the chat component directly without the loading check
  return (
    <View style={styles.container}>
      <ChatHeader 
        client={client ? {
          id: client.id,
          name: client.name || client.phone,
          phone: client.phone,
          status: 'active', // Explicitly set status
          company_id: client.company_id,
          created_at: client.created_at,
          chat_theme: client.chat_theme,
          preferences: client.preferences || {},
          unread_count: client.unread_count || 0
        } : null}
        chatTheme={chatTheme}
        onOpenColorPicker={openColorPicker}
        toggleMute={toggleMute}
      />
      <KeyboardAvoidingView 
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
      >
        <View style={[styles.content, { backgroundColor: chatTheme.background, flex: 1 }]}>
          <FlatList
            ref={flatListRef}
            data={displayMessages}
            keyExtractor={(item: ChatMessage) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.messagesContainer}
            inverted={true}
            
            // CRITICAL SCROLL SETTINGS:
            maintainVisibleContentPosition={{
              minIndexForVisible: 0
            }}
            automaticallyAdjustContentInsets={false}
            automaticallyAdjustKeyboardInsets={false}
            
            // Better handling of scroll events
            onScroll={handleScroll}
            scrollEventThrottle={16}
            
            // SIMPLIFIED onEndReached - directly call loadOlderMessages without checks
            onEndReached={() => {
              console.log("⚡️ onEndReached triggered - DIRECTLY LOADING");
              loadOlderMessages();
            }}
            onEndReachedThreshold={0.1}
            
            // Performance settings
            removeClippedSubviews={true}
            maxToRenderPerBatch={10}
            windowSize={10}
            initialNumToRender={10}
            
            // Add Load More button to the FOOTER (which appears at the TOP since list is inverted)
            ListFooterComponent={
              <View style={styles.loadMoreContainer}>
                {loadingOlderMessages ? (
                  <ActivityIndicator color={client?.chat_theme?.bubbleOutgoing || '#007AFF'} size="small" />
                ) : (
                  <TouchableOpacity
                    style={styles.loadMoreButton}
                    onPress={() => {
                      console.log("⚡️ LOAD MORE BUTTON PRESSED");
                      loadOlderMessages();
                    }}
                  >
                    <Text style={styles.loadMoreText}>Load More Messages</Text>
                  </TouchableOpacity>
                )}
              </View>
            }
          />
          
          {/* Instagram-style New Message indicator - position absolute and moved outside FlatList's parent container */}
          <View pointerEvents="box-none" style={styles.badgeContainer}>
            {hasNewMessages && (
              <TouchableOpacity 
                style={[
                  styles.newMessageIndicator, 
                  { 
                    backgroundColor: client?.chat_theme?.bubbleOutgoing || '#007AFF',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 3 },
                    shadowOpacity: 0.7,
                    shadowRadius: 8,
                    elevation: 10,
                    paddingVertical: 6,
                    paddingHorizontal: 12,
                    borderRadius: 15,
                    borderWidth: 0
                  }
                ]}
                onPress={() => {
                  console.log("New message indicator pressed - scrolling to bottom");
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
                      console.log("Aggressive reset after badge click");
                      isLoadingOlderRef.current = false;
                      setLoadingOlderMessages(false);
                      setHasMoreMessages(true);
                      
                      // IMPORTANT NEW ADDITIONS:
                      // This essentially mimics what happens when keyboard appears, which user reported fixes the issue
                      if (flatListRef.current) {
                        flatListRef.current.recordInteraction();
                        flatListRef.current.setNativeProps({
                          scrollEnabled: true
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
                <MaterialCommunityIcons name="chevron-down" size={14} color="#FFFFFF" />
                <Text style={[
                  styles.newMessageText, 
                  { 
                    fontSize: 12, 
                    fontWeight: '600',
                    marginLeft: 3
                  }
                ]}>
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
            }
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
                console.log("Send button pressed");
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
            {editingColor && COLOR_PRESETS[editingColor]?.map((preset) => (
              <TouchableOpacity
                key={`${editingColor}-${preset.id}`}
                onPress={async () => {
                  await handleThemeUpdate(preset.color);
                }}
                style={[
                  styles.colorSwatch,
                  { backgroundColor: preset.color },
                  chatTheme[editingColor] === preset.color && styles.selectedSwatch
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
    paddingBottom: 40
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
    flex: 1/3,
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
    paddingBottom: 40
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
});

export default function Page() {
  return <ChatDetailScreen />;
}