import React, { useEffect, useRef, useState, useMemo } from 'react';
import { View, StyleSheet, FlatList, TextInput, KeyboardAvoidingView, Platform, Animated } from 'react-native';
import { Text, IconButton, useTheme, ActivityIndicator, Menu, Portal, Modal, Button, Surface, SegmentedButtons } from 'react-native-paper';
import { useLocalSearchParams, router, useNavigation } from 'expo-router';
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
  const { clients, updateClient } = useClientStore();
  const navigation = useNavigation();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const messageAnimation = useRef(new Animated.Value(0)).current;
  const sendingMessages = useRef(new Set()).current;
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [editingColor, setEditingColor] = useState<keyof ChatTheme | null>(null);
  const [tempTheme, setTempTheme] = useState<ChatTheme | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const incomingAnimation = useRef(new Animated.Value(0)).current;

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

  // Add theme button to header
  useEffect(() => {
    navigation.setOptions({
      title: client?.name || 'Chat',
      headerSubtitle: client?.phone || '',
      headerRight: () => (
        <Menu
          visible={showMenu}
          onDismiss={() => setShowMenu(false)}
          anchor={
            <IconButton
              icon="palette"
              size={24}
              onPress={() => setShowMenu(true)}
            />
          }
        >
          <Menu.Item 
            onPress={() => {
              setShowMenu(false);
              openColorPicker('bubbleOutgoing');
            }} 
            title="Outgoing Bubbles" 
          />
          <Menu.Item 
            onPress={() => {
              setShowMenu(false);
              openColorPicker('bubbleIncoming');
            }} 
            title="Incoming Bubbles" 
          />
          <Menu.Item 
            onPress={() => {
              setShowMenu(false);
              openColorPicker('background');
            }} 
            title="Background" 
          />
        </Menu>
      ),
    });
  }, [navigation, client]);

  // Update the realtime subscription useEffect
  useEffect(() => {
    console.log('Setting up message subscription for client:', id);
    
    const messageChannel = supabase
      .channel(`messages:client_id=eq.${id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `client_id=eq.${id}`,
        },
        async (payload) => {
          console.log('Received message update:', payload);
          
          if (payload.eventType === 'INSERT') {
            const newMessage = payload.new;
            
            if (newMessage.direction === 'inbound') {
              try {
                if (Platform.OS !== 'web') {
                  Vibration.vibrate(200);
                }
              } catch (error) {
                console.log('Error with notification:', error);
              }
            }
            
            // Reset animation value
            incomingAnimation.setValue(0);
            
            // Add message and scroll in one go
            useMessageStore.setState(state => ({
              messages: [...state.messages, newMessage]
            }), () => {
              if (flatListRef.current) {
                flatListRef.current.scrollToOffset({ 
                  offset: 999999, 
                  animated: true 
                });
              }
            });
            
            // Animate new message
            Animated.spring(incomingAnimation, {
              toValue: 1,
              useNativeDriver: true,
              damping: 12,
              stiffness: 100,
              mass: 0.5,
            }).start();
          }
        }
      )
      .subscribe();

    return () => {
      console.log('Cleaning up message subscription');
      supabase.removeChannel(messageChannel);
    };
  }, [id]);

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
  const ChatHeader = () => (
    <SafeAreaView style={[styles.header, { backgroundColor: chatTheme.headerBackground || '#007AFF' }]}>
      <View style={styles.headerContent}>
        <IconButton 
          icon="arrow-left" 
          iconColor="white" 
          onPress={() => router.back()} 
        />
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>{client?.name || 'Chat'}</Text>
          <Text style={styles.headerSubtitle}>{client?.phone || ''}</Text>
        </View>
        <Menu
          visible={showMenu}
          onDismiss={() => setShowMenu(false)}
          anchor={
            <IconButton
              icon="palette"
              iconColor="white"
              onPress={() => setShowMenu(true)}
            />
          }
        >
          <Menu.Item 
            onPress={() => {
              setShowMenu(false);
              openColorPicker('headerBackground');
            }} 
            title="Header Color" 
          />
          <Menu.Item 
            onPress={() => {
              setShowMenu(false);
              openColorPicker('bubbleOutgoing');
            }} 
            title="Outgoing Bubbles" 
          />
          <Menu.Item 
            onPress={() => {
              setShowMenu(false);
              openColorPicker('bubbleIncoming');
            }} 
            title="Incoming Bubbles" 
          />
          <Menu.Item 
            onPress={() => {
              setShowMenu(false);
              openColorPicker('textOutgoing');
            }} 
            title="Outgoing Text" 
          />
          <Menu.Item 
            onPress={() => {
              setShowMenu(false);
              openColorPicker('textIncoming');
            }} 
            title="Incoming Text" 
          />
        </Menu>
      </View>
    </SafeAreaView>
  );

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

  // Add this component inside ChatDetailScreen
  const UnknownClientHeader = () => {
    const handleCreateClient = () => {
      // Navigate to new client screen with pre-filled phone
      router.push({
        pathname: '/clients/new',
        params: { 
          phone: id,
          returnTo: `/messages/${id}`
        }
      });
    };

    return (
      <View style={styles.unknownClientBanner}>
        <Text style={styles.unknownClientText}>Unknown number</Text>
        <Button 
          mode="contained"
          onPress={handleCreateClient}
          style={styles.createClientButton}
        >
          Create Client
        </Button>
      </View>
    );
  };

  // Add this near the top of the component
  useEffect(() => {
    // Subscribe to message updates
    const unsubscribe = useMessageStore.getState().subscribeToMessages();
    
    return () => {
      // Cleanup subscription when component unmounts
      unsubscribe();
    };
  }, []);

  // Update the FlatList to scroll on new messages
  useEffect(() => {
    if (sortedMessages.length > 0) {
      requestAnimationFrame(() => {
        flatListRef.current?.scrollToOffset({ 
          offset: 999999,
          animated: true 
        });
      });
    }
  }, [sortedMessages.length]);

  if (messagesLoading || !client) {
    return <ActivityIndicator style={styles.loading} />;
  }

  return (
    <View style={styles.container}>
      {client?.name?.startsWith('Unknown') && <UnknownClientHeader />}
      <ChatHeader />
      <View style={[styles.content, { backgroundColor: chatTheme.background }]}>
      <FlatList
          ref={flatListRef}
          data={sortedMessages}
          inverted={false}
          keyExtractor={(item) => item.id}
          style={styles.messageList}
          contentContainerStyle={styles.messageListContent}
          onLayout={() => {
            // Single scroll on initial layout, with a shorter delay
            if (flatListRef.current && sortedMessages.length > 0) {
              requestAnimationFrame(() => {
                flatListRef.current?.scrollToOffset({ 
                  offset: 999999,
                  animated: false 
                });
              });
            }
          }}
          onContentSizeChange={() => {
            // Only scroll on content size change if we have messages
            if (flatListRef.current && sortedMessages.length > 0) {
              flatListRef.current.scrollToOffset({ 
                offset: 999999,
                animated: true 
              });
            }
          }}
          renderItem={renderMessage}
          maintainVisibleContentPosition={{
            minIndexForVisible: 0,
            autoscrollToTopThreshold: 10,
          }}
          initialNumToRender={20} // Add this to improve initial render
          maxToRenderPerBatch={10} // Add this to smooth rendering
          windowSize={10} // Add this to optimize memory usage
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
    paddingBottom: 40, // Add extra padding at bottom
    justifyContent: 'flex-end', // This helps push content to bottom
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
    width: '100%',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 12,
  },
  headerTextContainer: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 15,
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
  unknownClientBanner: {
    backgroundColor: '#FFE58F',
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#FFD666',
  },
  unknownClientText: {
    color: '#D48806',
    fontSize: 16,
  },
  createClientButton: {
    marginLeft: 8,
  },
});
