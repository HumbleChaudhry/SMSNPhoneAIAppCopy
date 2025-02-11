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

interface ColorPresets {
  [key: string]: string[];
  headerBackground: string[];
  bubbleOutgoing: string[];
  bubbleIncoming: string[];
  textOutgoing: string[];
  textIncoming: string[];
  background: string[];
}

// Add error type
type ApiError = {
  message: string;
  code?: string;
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
    return foundClient ? {
      ...foundClient,
      chat_theme: foundClient.chat_theme || {
        headerBackground: '#007AFF',
        bubbleOutgoing: '#007AFF',
        bubbleIncoming: '#E9E9EB',
        textOutgoing: '#FFFFFF',
        textIncoming: '#000000',
        background: '#FFFFFF'
      }
    } : null;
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
        (payload) => {
          console.log('Received message update:', payload);
          switch (payload.eventType) {
            case 'INSERT':
              // Add new message to store
              const newMessage = payload.new;
              
              // Reset animation value
              incomingAnimation.setValue(0);
              
              // Add message to store
              useMessageStore.setState(state => ({
                messages: [...state.messages, newMessage]
              }));
              
              // Animate new message
              Animated.spring(incomingAnimation, {
                toValue: 1,
                useNativeDriver: true,
                damping: 15,
                stiffness: 100,
              }).start();
              
              // Scroll to bottom
              setTimeout(() => {
                flatListRef.current?.scrollToEnd?.({ animated: true });
              }, 100);
              break;
              
            case 'UPDATE':
              // Update message status
              const updatedMessage = payload.new;
              useMessageStore.setState(state => ({
                messages: state.messages.map(msg => 
                  msg.id === updatedMessage.id ? updatedMessage : msg
                )
              }));
              break;
              
            case 'DELETE':
              // Remove deleted message
              const deletedId = payload.old.id;
              useMessageStore.setState(state => ({
                messages: state.messages.filter(msg => msg.id !== deletedId)
              }));
              break;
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

    // Reset animation value
    messageAnimation.setValue(0);

    // Create temp message with correct structure
    const tempMessage = {
      id: `temp-${Date.now()}`,
      body: content,  // Changed from content to body
      direction: 'outbound',
      status: 'sending',
      created_at: new Date().toISOString(),
      client_id: id,
      from_number: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
      to_number: client.phone
    };

    // Add to messages immediately
    useMessageStore.setState(state => ({
      messages: [...state.messages, tempMessage]
    }));

    // Animate the new message appearing
    Animated.spring(messageAnimation, {
      toValue: 1,
      useNativeDriver: true,
      damping: 15,
      stiffness: 100,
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
    headerBackground: ['#007AFF', '#34C759', '#FF2D55', '#5856D6', '#FF9500'],
    bubbleOutgoing: ['#007AFF', '#34C759', '#FF2D55', '#5856D6', '#FF9500'],
    bubbleIncoming: ['#E9E9EB', '#2C2C2E', '#D1D1D6', '#48484A', '#636366'],
    textOutgoing: ['#FFFFFF', '#000000'],
    textIncoming: ['#000000', '#FFFFFF'],
    background: ['#FFFFFF', '#000000', '#F2F2F7', '#1C1C1E'],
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
  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isOutbound = item.direction === 'outbound';
    const isNew = item.id === sortedMessages[sortedMessages.length - 1]?.id;
    
    return (
      <Animated.View 
        style={[
          styles.messageBubble,
          {
            backgroundColor: isOutbound ? 
              client?.chat_theme?.bubbleOutgoing || '#007AFF' : 
              client?.chat_theme?.bubbleIncoming || '#E9E9EB',
            alignSelf: isOutbound ? 'flex-end' : 'flex-start',
            marginLeft: isOutbound ? '15%' : 0,
            marginRight: isOutbound ? 0 : '15%',
            transform: isNew && !isOutbound ? [{
              scale: incomingAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [0.5, 1],
              })
            }] : [],
            opacity: isNew && !isOutbound ? 
              incomingAnimation : 1,
          },
          item.status === 'sending' && {
            opacity: messageAnimation.interpolate({
              inputRange: [0, 1],
              outputRange: [0.5, 1],
            }),
          }
        ]}
      >
        <Text style={[
          styles.messageText,
          {
            color: isOutbound ? 
              client?.chat_theme?.textOutgoing || '#FFFFFF' : 
              client?.chat_theme?.textIncoming || '#000000'
          }
        ]}>
          {item.body}
        </Text>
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

  if (messagesLoading || !client) {
    return <ActivityIndicator style={styles.loading} />;
  }

  return (
    <View style={styles.container}>
      <ChatHeader />
      <View style={[styles.content, { backgroundColor: chatTheme.background }]}>
      <FlatList
          ref={flatListRef}
          data={sortedMessages}
          inverted={false}
        keyExtractor={(item) => item.id}
          style={styles.messageList}
          contentContainerStyle={styles.messageListContent}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd?.({ animated: true })}
          renderItem={renderMessage}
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
            {editingColor && COLOR_PRESETS[editingColor]?.map((color) => (
              <TouchableOpacity
                key={color}
                onPress={async () => {
                  if (!editingColor || !client) return;
                  const newTheme = { ...chatTheme, [editingColor]: color };
                  try {
                    // Update in database
                    await updateClient(id, { chat_theme: newTheme });
                    
                    // Update in local store
                    const updatedClient = { ...client, chat_theme: newTheme };
                    const updatedClients = clients.map(c => 
                      c.id === id ? updatedClient : c
                    );
                    useClientStore.setState({ clients: updatedClients });
                    
                    // Close modal
                    setShowColorPicker(false);
                  } catch (error) {
                    console.error('Failed to update theme:', error);
                  }
                }}
            style={[
                  styles.colorSwatch,
                  { backgroundColor: color },
                  chatTheme[editingColor] === color && styles.selectedSwatch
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
  },
  sentWrapper: {
    alignSelf: 'flex-end',
  },
  receivedWrapper: {
    alignSelf: 'flex-start',
  },
  messageBubble: {
    borderRadius: 20,
    padding: 12,
    maxWidth: '100%',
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
  inboundMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#E8E8E8',
    marginRight: '15%',
  },
  outboundMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF',
    marginLeft: '15%',
  },
  inboundText: {
    color: '#000000',
  },
  outboundText: {
    color: '#FFFFFF',
  },
});
