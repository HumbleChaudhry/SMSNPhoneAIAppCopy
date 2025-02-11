import React, { useEffect, useRef, useState, useMemo } from 'react';
import { View, StyleSheet, FlatList, TextInput, KeyboardAvoidingView, Platform, Animated } from 'react-native';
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
import { Client } from '../../../src/stores/ClientStore';
import { Message } from '../../../src/stores/MessageStore';
import { Vibration } from 'react-native';
import { Header } from '@react-navigation/elements';
import { useNavigation } from '@react-navigation/native';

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

  const chatTheme = useMemo(() => ({
    headerBackground: client?.chat_theme?.headerBackground || '#007AFF',
    bubbleOutgoing: client?.chat_theme?.bubbleOutgoing || '#007AFF',
    bubbleIncoming: client?.chat_theme?.bubbleIncoming || '#E9E9EB',
    textOutgoing: client?.chat_theme?.textOutgoing || '#FFFFFF',
    textIncoming: client?.chat_theme?.textIncoming || '#000000',
    background: client?.chat_theme?.background || '#FFFFFF'
  }), [client?.chat_theme]);

  const openColorPicker = (colorType: keyof ChatTheme) => {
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
    const [menuVisible, setMenuVisible] = useState(false);

    const handleBackPress = () => {
      router.back(); // Changed from replace to back
    };

    const handleClientPress = () => {
      if (!client?.id) return;
      router.push(`/clients/${client.id}`);
    };

    const handleMenuPress = () => {
      setMenuVisible(true);
    };

    return (
      <SafeAreaView style={[styles.header, { backgroundColor: chatTheme.headerBackground || '#007AFF' }]}>
        <View style={styles.headerContent}>
          <TouchableOpacity 
            onPress={handleBackPress}
            style={styles.backButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <IconButton 
              icon="arrow-left" 
              iconColor="white"
              style={styles.iconButton}
            />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.headerTextContainer}
            onPress={handleClientPress}
          >
            <Text style={styles.headerTitle} numberOfLines={1}>
              {isUnknownClient ? client?.phone : client?.name}
            </Text>
            {!isUnknownClient && (
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {client?.phone}
              </Text>
            )}
          </TouchableOpacity>

          {isUnknownClient ? (
            <TouchableOpacity
              onPress={handleClientPress}
              style={styles.addClientButton}
            >
              <Text style={styles.addClientLabel}>Add Client</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={handleMenuPress}
              style={styles.menuButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <IconButton
                icon="palette"
                iconColor="white"
                style={styles.iconButton}
              />
            </TouchableOpacity>
          )}

          <Portal>
            <Menu
              visible={menuVisible}
              onDismiss={() => setMenuVisible(false)}
              anchor={{ x: Platform.OS === 'ios' ? 350 : 320, y: 50 }}
              style={styles.colorMenu}
            >
              <Menu.Item 
                onPress={() => {
                  setMenuVisible(false);
                  openColorPicker('headerBackground');
                }}
                title="Header Color"
              />
              <Menu.Item 
                onPress={() => {
                  setMenuVisible(false);
                  openColorPicker('bubbleOutgoing');
                }}
                title="Outgoing Bubbles"
              />
              <Menu.Item 
                onPress={() => {
                  setMenuVisible(false);
                  openColorPicker('bubbleIncoming');
                }}
                title="Incoming Bubbles"
              />
              <Menu.Item 
                onPress={() => {
                  setMenuVisible(false);
                  openColorPicker('background');
                }}
                title="Background"
              />
            </Menu>
          </Portal>
        </View>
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

  // Update the message rendering to handle both directions
  const renderMessage = ({ item, index }: { item: ChatMessage; index: number }) => {
    const isOutbound = item.direction === 'outbound';
    const isNew = index === sortedMessages.length - 1;
    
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

    return (
      <Animated.View
        style={[
          styles.messageWrapper,
          isOutbound ? styles.sentWrapper : styles.receivedWrapper,
          animatedStyle,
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
  };

  const handleThemeUpdate = async (color: string) => {
    if (!editingColor || !client) return;
    
    const newTheme = { ...chatTheme, [editingColor]: color };
    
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
      
      // Close modal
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
    fontSize: 17,
    fontWeight: '600',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    marginTop: 2,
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
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 2,
  },
  addButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginRight: 8,
  },
  addButtonLabel: {
    color: '#fff',
    fontSize: 14,
  },
});
