import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, FlatList, TextInput, KeyboardAvoidingView, Platform, Animated, Image, Dimensions, Alert } from 'react-native';
import { Text, IconButton, useTheme, ActivityIndicator, Menu, Portal, Modal, Button, Surface, SegmentedButtons } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useMessageStore } from '../../src/stores/MessageStore';
import { useClientStore } from '../../src/stores/ClientStore';
import { formatDistanceToNow } from 'date-fns';
import { Keyboard } from 'react-native';
import { TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Message } from '../../src/stores/MessageStore';
import { Vibration } from 'react-native';
import { Header } from '@react-navigation/elements';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Client } from '../../src/stores/ClientStore';
import ChatHeader from './components/ChatHeader';
import { useToastStore } from '../../src/components/Toast';

// Add these types at the top
type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

interface ChatTheme {
  headerBackground: string;
  bubbleOutgoing: string;
  bubbleIncoming: string;
  textOutgoing: string;
  textIncoming: string;
  background: string;
}

interface ChatMessage extends Message {
  scrollToEnd?: () => void;
  isTemp?: boolean;
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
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

const showToast = (message: string) => {
  // Use the correct method from useToastStore
  useToastStore.getState().showToast(message, 'success');
};

export default function ChatDetailScreen() {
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

  const client = useMemo(() => {
    const foundClient = clients.find(c => c.id === id);
    if (!foundClient) return null;

    // Initialize MESSAGE_COLORS from stored theme if it exists
    if (foundClient.chat_theme) {
      MESSAGE_COLORS.outbound.bubble = foundClient.chat_theme.bubbleOutgoing;
      MESSAGE_COLORS.outbound.text = foundClient.chat_theme.textOutgoing;
      MESSAGE_COLORS.inbound.bubble = foundClient.chat_theme.bubbleIncoming;
      MESSAGE_COLORS.inbound.text = foundClient.chat_theme.textIncoming;
    }

    return {
      ...foundClient,
      chat_theme: foundClient.chat_theme || {
        headerBackground: '#007AFF',
        bubbleOutgoing: '#007AFF',
        bubbleIncoming: '#E9E9EB',
        textOutgoing: '#FFFFFF',
        textIncoming: '#000000',
        background: '#FFFFFF'
      }
    };
  }, [clients, id]);

  const displayMessages = useMemo(() => {
    // Only include messages for this client
    const clientMessages = messages.filter(m => m.client_id === id);
    
    // Create a map to track unique messages - using message content as a key for pending messages
    const messageMap = new Map<string, ChatMessage>();
    
    // First, process server-confirmed messages
    clientMessages.forEach(message => {
      // For non-temporary messages, use ID as the key
      if (!message.id.startsWith('temp-')) {
        messageMap.set(message.id, message);
      }
    });
    
    // Then, add temporary messages only if we don't have a server version
    clientMessages.forEach(message => {
      if (message.id.startsWith('temp-')) {
        // Check if we have content-matching messages
        let hasConfirmedVersion = false;
        
        // See if there's a non-temporary message with the same content
        messageMap.forEach((confirmedMsg) => {
          if (confirmedMsg.body === message.body && 
              confirmedMsg.direction === 'outbound' &&
              confirmedMsg.client_id === message.client_id) {
            hasConfirmedVersion = true;
          }
        });
        
        // Only include this temp message if we don't have a confirmed version
        if (!hasConfirmedVersion) {
          messageMap.set(message.id, message);
        }
      }
    });
    
    // Convert back to array and sort by timestamp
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
        setKeyboardHeight(e.endCoordinates.height);
        // Add null check here too
        setTimeout(() => {
          flatListRef.current?.scrollToEnd?.({ animated: true });
        }, 100);
      }
    );
    
    const keyboardWillHide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );

    return () => {
      keyboardWillShow.remove();
      keyboardWillHide.remove();
    };
  }, []);

  // Modify the useEffect for real-time subscription to handle message status updates
  const initialMessagesFetchedRef = useRef(false);

  useEffect(() => {
    // Skip if we've already set up the subscription
    if (initialMessagesFetchedRef.current) return;
    
    console.log('Setting up message subscription for chat');
    
    // Mark that we've done the initial fetch
    initialMessagesFetchedRef.current = true;
    
    // Load initial messages
    fetchMessages();
    
    // Set up subscription with unique channel name
    const messageSubscription = supabase
      .channel(`messages_${id}_${Date.now()}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public', 
        table: 'messages',
        filter: `client_id=eq.${id}`,
      }, async (payload) => {
        console.log('Message change received:', payload.new.id);
        
        // Skip if we've already processed this message
        if (processedMessageIds.has(payload.new.id)) {
          console.log('Message already processed, skipping:', payload.new.id);
          return;
        }
        
        // Mark this message as processed
        processedMessageIds.add(payload.new.id);
        
        // For outbound messages, check if this matches a pending message
        if (payload.new.direction === 'outbound') {
          console.log('Received confirmation for outbound message:', payload.new.id);
          
          // Check if we have any pending messages with matching content
          let matchingTempId: string | null = null;
          
          // Find any temp message that has the same content
          pendingMessages.forEach((content, tempId) => {
            if (content === payload.new.body) {
              matchingTempId = tempId;
            }
          });
          
          if (matchingTempId) {
            console.log('Found matching temp message:', matchingTempId);
            
            // Update the temp message with the real ID and mark as delivered
            useMessageStore.setState(state => {
              const updatedMessages = state.messages.map(m => {
                if (m.id === matchingTempId) {
                  // Replace the temp message with the confirmed one
                  return { 
                    ...payload.new, 
                    status: 'delivered' as MessageStatus 
                  };
                }
                return m;
              });
              
              return { messages: updatedMessages };
            });
            
            // Remove from pending messages
            pendingMessages.delete(matchingTempId);
          } else {
            // This is an outbound message we didn't track (maybe from another device)
            // Add it to the store with delivered status
            useMessageStore.setState(state => {
              const serverMessage = { 
                ...payload.new, 
                status: 'delivered' as MessageStatus 
              };
              return { messages: [serverMessage, ...state.messages] };
            });
            
            // Force scroll to bottom for new messages from other devices
            setTimeout(() => {
              scrollToBottom(true);
            }, 100);
          }
        } else {
          // For inbound messages, just refresh and scroll to bottom
          fetchMessages();
          
          // Force scroll to bottom for incoming messages
          setTimeout(() => {
            scrollToBottom(true);
          }, 100);
        }
      })
      .subscribe();
    
    return () => {
      if (messageSubscription) {
        messageSubscription.unsubscribe();
      }
      initialMessagesFetchedRef.current = false;
    };
  }, [id, fetchMessages, processedMessageIds, pendingMessages]);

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

  const handleSend = async () => {
    if (!message.trim()) return;
    
    try {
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
      
      // Add the temporary message to the message store manually
      useMessageStore.setState(state => ({
        messages: [tempMessage, ...state.messages]
      }));
      
      // Always scroll to bottom when sending a new message, regardless of loading state
      setTimeout(() => {
        scrollToBottom(true);
      }, 100);
      
      // Send the message to the server
      const sentMessage = await sendMessage(messageContent, id);
      
      // Update the temporary message with the real message ID and 'sent' status
      if (sentMessage) {
        useMessageStore.setState(state => ({
          messages: state.messages.map(m => 
            m.id === tempId ? { ...sentMessage, status: 'sent' } : m
          )
        }));
        
        // After a short delay, update to "delivered" status
        setTimeout(() => {
          useMessageStore.setState(state => ({
            messages: state.messages.map(m => 
              m.id === sentMessage.id ? { ...m, status: 'delivered' } : m
            )
          }));
        }, 1000);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      // Show error toast
      useToastStore.getState().showToast('Failed to send message', 'error');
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

  // Then update the renderMessage function to use MessageItem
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
    }
  };

  // Modify the scrollToBottom function to always force scroll regardless of loading state
  const scrollToBottom = (animated = true) => {
    if (flatListRef.current && displayMessages.length > 0) {
      console.log('Manually scrolling to bottom of chat');
      flatListRef.current.scrollToOffset({ 
        offset: 0, 
        animated 
      });
    }
  };

  // Update the useEffect for initial scroll 
  useEffect(() => {
    // Only auto-scroll to bottom on initial load or when we explicitly need to (not when loading older messages)
    if (displayMessages.length > 0 && flatListRef.current && shouldScrollToBottomRef.current && !isLoadingOlderRef.current) {
      // Small timeout to ensure FlatList has rendered
      const timer = setTimeout(() => {
        try {
          // Use scrollToOffset with animated false for instant positioning
          flatListRef.current?.scrollToOffset({ 
            offset: 0, 
            animated: false 
          });
          console.log('Auto-scrolled to bottom of chat');
        } catch (error) {
          console.error('Error scrolling to bottom:', error);
        }
      }, 200);
      
      return () => clearTimeout(timer);
    }
  }, [displayMessages.length]); 

  // Update the initial loading effect
  useEffect(() => {
    const initializeChat = async () => {
      setIsInitializing(true);
      
      try {
        // Get the client if not already available
        if (!client) {
          try {
            const clientResponse = await supabase
              .from('clients')
              .select('*')
              .eq('id', id)
              .single();
            
            if (clientResponse.data) {
              // Use updateClient instead of setClient
              updateClient(id, clientResponse.data);
            }
          } catch (error) {
            console.error('Error fetching client:', error);
          }
        }
        
        // Only load the 10 most recent messages initially
        await loadMoreMessages(id, 10);
        
        // Mark as read after 2 seconds
        const markAsReadTimer = setTimeout(() => {
          markConversationAsRead(id);
        }, 2000);
        
        setIsInitializing(false);
        
        return () => clearTimeout(markAsReadTimer);
      } catch (error) {
        console.error('Error initializing chat:', error);
        setIsInitializing(false);
      }
    };
    
    initializeChat();
  }, [id, client, updateClient, loadMoreMessages, markConversationAsRead]);

  // Update the loadOlderMessages function
  const loadOlderMessages = async () => {
    if (loadingOlderMessages || !hasMoreMessages) return;
    
    console.log('Loading older messages...');
    setLoadingOlderMessages(true);
    
    // Set the flag to prevent auto-scrolling after loading older messages
    isLoadingOlderRef.current = true;
    // Ensure we don't auto-scroll to bottom for displayMessages changes
    shouldScrollToBottomRef.current = false;
    
    try {
      const hasMore = await loadMoreMessages(id, 10);
      setHasMoreMessages(hasMore);
      console.log('Loaded older messages, more available:', hasMore);
    } catch (error) {
      console.error('Error loading older messages:', error);
    } finally {
      setLoadingOlderMessages(false);
      // Keep isLoadingOlderRef.current as true so we don't auto-scroll
    }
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
      } else {
        console.log('Client mute preferences saved to database');
      }
      
    } catch (error) {
      console.error('Error toggling mute:', error);
    }
  };

  // Fix the markMessagesAsRead function to prevent recursion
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
      
      // Update client locally - use full client object to prevent TypeScript errors
      updateClient(id, { 
        ...client,
        unread_count: 0 
      });
      
    } catch (error) {
      console.error('Error in markMessagesAsRead:', error);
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
            
            console.log('New inbound message received while chat open, marking as read:', payload.new.id);
            
            // Mark new message as read immediately
            const { error } = await supabase
              .from('messages')
              .update({ read_at: new Date().toISOString() })
              .eq('id', payload.new.id);
              
            if (error) {
              console.error('Error marking new message as read:', error);
            }
            
            // Update client locally
            updateClient(id, { 
              ...client,
              unread_count: 0 
            });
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

  // Just render the chat component directly without the loading check
  return (
    <View style={styles.container}>
      <ChatHeader 
        client={client}
        chatTheme={chatTheme}
        onOpenColorPicker={openColorPicker}
        toggleMute={toggleMute}
      />
      <View style={[styles.content, { backgroundColor: chatTheme.background }]}>
      <FlatList
          ref={flatListRef}
          data={displayMessages}
          keyExtractor={item => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesContainer}
          inverted={true}
          onEndReached={loadOlderMessages}
          onEndReachedThreshold={0.1}
          maintainVisibleContentPosition={{
            minIndexForVisible: 0,
            autoscrollToTopThreshold: 100
          }}
          ListFooterComponent={loadingOlderMessages ? (
            <View style={styles.loadingMore}>
              <ActivityIndicator color={client?.chat_theme?.bubbleOutgoing || '#8F0B0B'} size="small" />
            </View>
          ) : null}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={10}
        />
      </View>
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <View style={styles.inputWrapper}>
          <View style={styles.inputContainer}>
            <IconButton icon="paperclip" size={24} />
            <TextInput
              style={[styles.input, { maxHeight: 100 }]}
              value={message}
              onChangeText={(text: string) => setMessage(text)}
              placeholder="iMessage"
              multiline
            />
            <IconButton 
              icon="send"
              size={24}
              onPress={handleSend}
              disabled={!message.trim()}
            />
          </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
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
  input: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 8,
    fontSize: 16,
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
  loadingMore: {
    padding: 10,
    alignItems: 'center'
  },
});