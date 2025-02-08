import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Text, Card, useTheme, ActivityIndicator } from 'react-native-paper';
import { useLocalSearchParams } from 'expo-router';
import { useMessageStore } from '../../../src/stores/MessageStore';
import { useClientStore } from '../../../src/stores/ClientStore';
import { formatDistanceToNow } from 'date-fns';

export default function ChatDetailScreen() {
  const { id } = useLocalSearchParams();
  const theme = useTheme();
  const { messages, loading: messagesLoading } = useMessageStore();
  const { clients, loading: clientsLoading } = useClientStore();

  // Get all messages for this client
  const clientMessages = messages.filter((m) => m.client_id === id);
  const client = clients.find((c) => c.id === id);

  if (messagesLoading || clientsLoading) {
    return <ActivityIndicator style={styles.loading} />;
  }

  if (!client) {
    return (
      <View style={styles.container}>
        <Text>Client not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={clientMessages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Card
            style={[
              styles.messageCard,
              item.direction === 'outbound'
                ? styles.sentMessage
                : styles.receivedMessage,
            ]}
          >
            <Card.Content>
              <Text>{item.content}</Text>
              <Text style={styles.timestamp}>
                {formatDistanceToNow(new Date(item.created_at), {
                  addSuffix: true,
                })}
              </Text>
            </Card.Content>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageCard: {
    margin: 8,
    maxWidth: '80%',
  },
  sentMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF',
  },
  receivedMessage: {
    alignSelf: 'flex-start',
    backgroundColor: 'white',
  },
  timestamp: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 4,
  },
});
