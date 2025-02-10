import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, FlatList, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, IconButton, useTheme, ActivityIndicator } from 'react-native-paper';
import { useLocalSearchParams } from 'expo-router';
import { useMessageStore } from '../../../src/stores/MessageStore';
import { useClientStore } from '../../../src/stores/ClientStore';
import { formatDistanceToNow } from 'date-fns';

export default function ChatDetailScreen() {
  const { id } = useLocalSearchParams();
  const theme = useTheme();
  const [message, setMessage] = React.useState('');
  const flatListRef = useRef(null);
  const { messages, loading: messagesLoading, sendMessage } = useMessageStore();
  const { clients, loading: clientsLoading } = useClientStore();

  const client = clients.find((c) => c.id === id);
  const clientMessages = messages.filter((m) => m.client_id === id);

  // Scroll to bottom on load and new messages
  useEffect(() => {
    if (flatListRef.current && clientMessages.length > 0) {
      setTimeout(() => {
        flatListRef.current.scrollToEnd({ animated: false });
      }, 100);
    }
  }, [clientMessages.length]);

  const handleSend = async () => {
    if (!message.trim()) return;
    try {
      await sendMessage(message, [id]);
      setMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const chatTheme = client?.chat_theme || {
    bubbleOutgoing: '#007AFF',
    bubbleIncoming: '#E9E9EB',
    textOutgoing: '#FFFFFF',
    textIncoming: '#000000',
    background: '#FFFFFF'
  };

  if (messagesLoading || clientsLoading) {
    return <ActivityIndicator style={styles.loading} />;
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: chatTheme.background }]}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerName}>{client?.name}</Text>
        <Text style={styles.headerPhone}>{client?.phone}</Text>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={clientMessages}
        keyExtractor={(item) => item.id}
        style={styles.messageList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
        renderItem={({ item }) => (
          <View
            style={[
              styles.messageWrapper,
              item.direction === 'outbound' ? styles.sentWrapper : styles.receivedWrapper,
            ]}
          >
            <View
              style={[
                styles.messageBubble,
                item.direction === 'outbound' 
                  ? [styles.sentBubble, { backgroundColor: chatTheme.bubbleOutgoing }]
                  : [styles.receivedBubble, { backgroundColor: chatTheme.bubbleIncoming }],
              ]}
            >
              <Text
                style={[
                  styles.messageText,
                  { color: item.direction === 'outbound' ? chatTheme.textOutgoing : chatTheme.textIncoming }
                ]}
              >
                {item.content}
              </Text>
              <Text style={styles.timestamp}>
                {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
              </Text>
            </View>
          </View>
        )}
      />

      {/* Input Area */}
      <View style={styles.inputContainer}>
        <IconButton icon="paperclip" size={24} onPress={() => {/* TODO: Handle attachments */}} />
        <TextInput
          style={styles.input}
          value={message}
          onChangeText={setMessage}
          placeholder="iMessage"
          placeholderTextColor="#999"
          multiline
        />
        <IconButton 
          icon="send"
          size={24}
          onPress={handleSend}
          disabled={!message.trim()}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerName: {
    fontSize: 17,
    fontWeight: '600',
  },
  headerPhone: {
    fontSize: 15,
    color: '#666',
    marginLeft: 8,
  },
  messageList: {
    flex: 1,
    padding: 10,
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
  timestamp: {
    fontSize: 11,
    opacity: 0.5,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    backgroundColor: '#F5F5F5',
  },
  input: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 8,
    fontSize: 16,
    maxHeight: 100,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
