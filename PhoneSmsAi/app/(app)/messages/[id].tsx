import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, FlatList, TextInput, KeyboardAvoidingView, Platform, Animated, Image, Dimensions } from 'react-native';
import { Text, IconButton, useTheme, ActivityIndicator, Menu, Portal, Modal, Button, Surface, SegmentedButtons } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useMessageStore } from '../../../src/stores/MessageStore';
import { useClientStore } from '../../../src/stores/ClientStore';
import { formatDistanceToNow } from 'date-fns';
import { Keyboard } from 'react-native';
import { TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../../lib/supabase';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Message } from '../../../src/stores/MessageStore';
import { Vibration } from 'react-native';
import { Header } from '@react-navigation/elements';
import { useNavigation } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ImageViewer } from './components/ImageViewer';
import { Client } from '../../../src/stores/ClientStore';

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

export default function ChatDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const [message, setMessage] = React.useState('');
  const flatListRef = useRef<FlatList<ChatMessage>>(null);
  const { messages, loading: messagesLoading, sendMessage, retryMessage } = useMessageStore();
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

  const clientMessages = messages.filter((m) => m.client_id === id);

  // Remove this line
  // const [sortedMessages, setSortedMessages] = useState([]);

  // And update the memoized value to include both sorting and temporary messages
  const sortedMessages = useMemo(() => {
    const allMessages = [...clientMessages];
    // Sort by date
    allMessages.sort((a, b) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    return allMessages;
  }, [clientMessages]);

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

  // Scroll to bottom on load and new messages
  useEffect(() => {
    if (flatListRef.current && clientMessages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd?.({ animated: false });
      }, 100);
    }
  }, [clientMessages.length]);

  // Update the realtime subscription useEffect
  useEffect(() => {
    console.log('Setting up message subscription for chat');
    const unsubscribe = useMessageStore.getState().subscribeToMessages();
    
    // Fetch initial messages
    useMessageStore.getState().fetchMessages();
    
    return () => {
      console.log('Cleaning up message subscription for chat');
      unsubscribe();
    };
  }, []);

  // Update the scroll effect
  useEffect(() => {
    if (!initialScrollDone.current && sortedMessages.length > 0) {
      // Initial scroll
      requestAnimationFrame(() => {
        flatListRef.current?.scrollToEnd({ animated: false });
        initialScrollDone.current = true;
      });
    } else if (sortedMessages.length > 0) {
      // Subsequent scrolls
      flatListRef.current?.scrollToEnd({ animated: true });
    }
  }, [sortedMessages.length]);

  useEffect(() => {
    if (client) {
      // Mark conversation as read when opening chat
      useClientStore.getState().markConversationAsRead(id);
    }
  }, [id, client]);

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
    if (!message.trim() || !client) return;
    const content = message.trim();
    setMessage('');

    const tempMessage = {
      id: `temp-${Date.now()}`,
      body: content,
      direction: 'outbound',
      status: 'sending',
      created_at: new Date().toISOString(),
      client_id: id,
      from_number: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
      to_number: client.phone
    };

    // Add message first
    useMessageStore.setState(state => ({
      messages: [...state.messages, tempMessage]
    }));

    // Ensure scroll to bottom happens after state update
    requestAnimationFrame(() => {
      if (flatListRef.current) {
        flatListRef.current.scrollToOffset({ 
          offset: 999999,
          animated: true 
        });
      }
    });

    // Start animation
    messageAnimation.setValue(0);
    Animated.spring(messageAnimation, {
      toValue: 1,
      useNativeDriver: true,
      damping: 12,
      stiffness: 100,
      mass: 0.5,
    }).start();

    try {
      await sendMessage(content, [id]);
    } catch (err) {
      const error = err as ApiError;
      console.error('Error sending message:', error);
      useMessageStore.setState(state => ({
        messages: state.messages.map(msg => 
          msg.id === tempMessage.id 
            ? { ...msg, status: 'failed', error: error.message }
            : msg
        )
      }));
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

  // Custom header component
  const ChatHeader = () => {
    const isUnknownClient = client?.name?.startsWith('Unknown');
    const [showProfileModal, setShowProfileModal] = useState(false);

    const handleSearch = (query: string) => {
      setSearchQuery(query);
      if (!query.trim()) {
        setSearchResults([]);
        return;
      }

      const results = sortedMessages.filter(msg => 
        msg.body.toLowerCase().includes(query.toLowerCase())
      );
      setSearchResults(results);
    };

    const fetchAttachments = async () => {
      // TODO: Implement actual attachment fetching
      // For now, return mock data
      return [
        {
          id: '1',
          type: 'image',
          url: 'https://example.com/image1.jpg',
          filename: 'image1.jpg',
          created_at: new Date().toISOString()
        }
      ];
    };

    return (
      <SafeAreaView style={[styles.header, { backgroundColor: chatTheme.headerBackground || '#000000' }]}>
        <View style={styles.headerContent}>
          <IconButton 
            icon="arrow-left" 
            iconColor="white" 
            onPress={() => router.back()} 
          />
          
          <TouchableOpacity 
            style={styles.headerTextContainer}
            onPress={() => setShowProfileModal(true)}
          >
            <Text style={styles.headerTitle}>
              {isUnknownClient ? client?.phone : client?.name}
            </Text>
            {!isUnknownClient && (
              <Text style={styles.headerSubtitle}>{client?.phone}</Text>
            )}
          </TouchableOpacity>

          <IconButton
            icon="phone"
            iconColor="white"
            onPress={() => {/* TODO: Implement call feature */}}
          />
        </View>

        {/* Instagram-style Profile Modal */}
        <Portal>
          <Modal
            visible={showProfileModal}
            onDismiss={() => setShowProfileModal(false)}
            contentContainerStyle={styles.profileModal}
          >
            <View style={styles.profileHeader}>
              <View style={styles.profileImageContainer}>
                {/* TODO: Add profile image */}
                <View style={styles.profileImagePlaceholder}>
                  <Text style={styles.profileImageInitial}>
                    {client?.name?.[0]?.toUpperCase() || '?'}
                  </Text>
                </View>
              </View>
              <Text style={styles.profileName}>{client?.name || client?.phone}</Text>
              <Text style={styles.profilePhone}>{client?.phone}</Text>
            </View>

            <View style={styles.profileActions}>
              <TouchableOpacity 
                style={styles.profileAction}
                onPress={() => router.push(`/clients/${client?.id}`)}
              >
                <IconButton icon="account" size={24} />
                <Text>Profile</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.profileAction}
                onPress={() => {
                  setShowProfileModal(false);
                  setIsSearching(true);
                }}
              >
                <IconButton icon="magnify" size={24} />
                <Text>Search</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.profileAction}
                onPress={() => client && toggleMute(client.id)}
              >
                <IconButton 
                  icon={client && mutedClients.has(client.id) ? "bell-off" : "bell"} 
                  size={24} 
                />
                <Text>{client && mutedClients.has(client.id) ? 'Unmute' : 'Mute'}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.themeSection}>
              <Text style={styles.sectionTitle}>Chat Theme</Text>
              <TouchableOpacity 
                style={styles.themeOption}
                onPress={() => {
                  openColorPicker('headerBackground');
                  setShowProfileModal(false);
                }}
              >
                <Text>Header Color</Text>
                <View style={[styles.colorPreview, { backgroundColor: chatTheme.headerBackground }]} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.themeOption}
                onPress={() => {
                  openColorPicker('bubbleOutgoing');
                  setShowProfileModal(false);
                }}
              >
                <Text>Outgoing Messages</Text>
                <View style={styles.messagePreview}>
                  <View style={[styles.colorPreview, { backgroundColor: chatTheme.bubbleOutgoing }]} />
                  <View style={[styles.colorPreview, { backgroundColor: chatTheme.textOutgoing }]} />
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.themeOption}
                onPress={() => {
                  openColorPicker('bubbleIncoming');
                  setShowProfileModal(false);
                }}
              >
                <Text>Incoming Messages</Text>
                <View style={styles.messagePreview}>
                  <View style={[styles.colorPreview, { backgroundColor: chatTheme.bubbleIncoming }]} />
                  <View style={[styles.colorPreview, { backgroundColor: chatTheme.textIncoming }]} />
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.attachmentsSection}>
              <Text style={styles.sectionTitle}>Attachments</Text>
              <View style={styles.attachmentTypes}>
                <TouchableOpacity 
                  style={styles.attachmentType}
                  onPress={() => {
                    setSelectedAttachmentType('image');
                    setShowAttachmentViewer(true);
                    setShowProfileModal(false);
                  }}
                >
                  <IconButton icon="image" size={24} />
                  <Text>Photos & Videos</Text>
                  <Text style={styles.attachmentCount}>
                    {attachments.filter(a => a.type === 'image').length}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.attachmentType}
                  onPress={() => {
                    setSelectedAttachmentType('file');
                    setShowAttachmentViewer(true);
                    setShowProfileModal(false);
                  }}
                >
                  <IconButton icon="file" size={24} />
                  <Text>Files</Text>
                  <Text style={styles.attachmentCount}>
                    {attachments.filter(a => a.type === 'file').length}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        </Portal>

        <Portal>
          <Modal
            visible={isSearching}
            onDismiss={() => {
              setIsSearching(false);
              setSearchQuery('');
              setSearchResults([]);
            }}
            contentContainerStyle={styles.searchModal}
          >
            <View style={styles.searchHeader}>
              <IconButton 
                icon="arrow-left" 
                onPress={() => setIsSearching(false)} 
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search messages..."
                value={searchQuery}
                onChangeText={handleSearch}
                autoFocus
              />
            </View>
            <FlatList
              data={searchResults}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={styles.searchResult}
                  onPress={() => {
                    scrollToMessage(item.id);
                    setIsSearching(false);
                  }}
                >
                  <Text style={styles.searchResultText}>{item.body}</Text>
                  <Text style={styles.searchResultTime}>
                    {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                  </Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                searchQuery ? (
                  <View style={styles.noResults}>
                    <Text>No messages found</Text>
                  </View>
                ) : null
              }
            />
          </Modal>
        </Portal>

        {/* Add the Attachment Viewer Modal */}
        <Portal>
          <Modal
            visible={showAttachmentViewer}
            onDismiss={() => setShowAttachmentViewer(false)}
            contentContainerStyle={styles.attachmentViewer}
          >
            <View style={styles.attachmentViewerHeader}>
              <IconButton 
                icon="arrow-left" 
                onPress={() => {
                  setShowAttachmentViewer(false);
                  setShowProfileModal(true);
                }}
              />
              <Text style={styles.attachmentViewerTitle}>
                {selectedAttachmentType === 'image' ? 'Photos & Videos' : 'Files'}
              </Text>
              <View style={{ width: 48 }} /> {/* Spacer for alignment */}
            </View>

            <FlatList
              data={attachments.filter(a => a.type === selectedAttachmentType)}
              keyExtractor={item => item.id}
              numColumns={selectedAttachmentType === 'image' ? 3 : 1}
              renderItem={({ item }) => (
                selectedAttachmentType === 'image' ? (
                  <TouchableOpacity style={styles.imageAttachment}>
                    <Image
                      source={{ uri: item.url }}
                      style={styles.attachmentThumbnail}
                      resizeMode="cover"
                    />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={styles.fileAttachment}>
                    <IconButton icon="file" size={24} />
                    <View style={styles.fileInfo}>
                      <Text style={styles.fileName}>{item.filename}</Text>
                      <Text style={styles.fileDate}>
                        {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )
              )}
              ListEmptyComponent={
                <View style={styles.emptyAttachments}>
                  <Text>No {selectedAttachmentType}s found</Text>
                </View>
              }
            />
          </Modal>
        </Portal>

        <GestureHandlerRootView>
          <ImageViewer 
            visible={showImageViewer}
            onDismiss={() => setShowImageViewer(false)}
            images={attachments.filter(a => a.type === 'image')}
            initialIndex={selectedImageIndex}
            onIndexChange={setSelectedImageIndex}
          />
        </GestureHandlerRootView>
      </SafeAreaView>
    );
  };
  

  // Add retry handler
  const handleRetry = async (failedMessage: ChatMessage) => {
    try {
      await sendMessage(failedMessage.body, [id]);
    } catch (error) {
      console.error('Error retrying message:', error);
    }
  };

  // Move this outside the renderMessage function
  const MessageItem = React.memo(({ item, index }: { item: ChatMessage; index: number }) => {
    const isOutbound = item.direction === 'outbound';
    const isNew = index === sortedMessages.length - 1;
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
        <Text style={styles.timestamp}>
          {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
        </Text>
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

  // Add this function at the top level of the component
  const scrollToBottom = (animated = true) => {
    if (flatListRef.current && sortedMessages.length > 0) {
      flatListRef.current.scrollToEnd({ animated });
    }
  };

  // Update the useEffect for initial scroll
  useEffect(() => {
    if (sortedMessages.length > 0) {
      // Scroll on mount
      setTimeout(() => scrollToBottom(false), 100);
    }
  }, []); // Empty dependency array for mount only

  // Update the initial loading effect
  useEffect(() => {
    const initializeChat = async () => {
      try {
        await Promise.all([
          useMessageStore.getState().fetchMessages(),
          useClientStore.getState().fetchClients()
        ]);
      } finally {
        setIsInitializing(false);
      }
    };

    initializeChat();
  }, []);

  // Add this function to handle scrolling to a specific message
  const scrollToMessage = (messageId: string) => {
    const index = sortedMessages.findIndex(msg => msg.id === messageId);
    if (index !== -1) {
      flatListRef.current?.scrollToIndex({
        index,
        animated: true,
        viewPosition: 0.5, // Center the message
        viewOffset: 100,
      });
      
      // Highlight the message briefly
      if (messageRefs.current[messageId]) {
        messageRefs.current[messageId].flash();
      }
    }
  };

  // Add mute functionality
  const toggleMute = async (clientId: string) => {
    if (!client) return;
    
    try {
      const newMutedState = !mutedClients.has(clientId);
      const newMutedClients = new Set(mutedClients);
      
      if (newMutedState) {
        newMutedClients.add(clientId);
      } else {
        newMutedClients.delete(clientId);
      }
      
      setMutedClients(newMutedClients);
      
      // Create a proper preferences object
      const preferences = {
        muted: newMutedState,
        ...(client.preferences || {}) // Spread existing preferences if any
      };
      
      // Update client with new preferences
      await updateClient(clientId, {
        preferences
      });
      
    } catch (error) {
      console.error('Error toggling mute:', error);
    }
  };

  // Update the loading check
  if (isInitializing || !client) {
    return <ActivityIndicator style={styles.loading} />;
  }

  return (
    <View style={styles.container}>
      <ChatHeader />
      <View style={[styles.content, { backgroundColor: chatTheme.background }]}>
      <FlatList
          ref={flatListRef}
          data={sortedMessages}
        keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          style={styles.messageList}
          contentContainerStyle={styles.messageListContent}
          onContentSizeChange={() => {
            if (!initialScrollDone.current) {
              flatListRef.current?.scrollToEnd({ animated: false });
              initialScrollDone.current = true;
            }
          }}
          maintainVisibleContentPosition={{
            minIndexForVisible: 0,
            autoscrollToTopThreshold: 10,
          }}
          initialNumToRender={20}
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
    padding: 16,
    paddingBottom: 40,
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
});
