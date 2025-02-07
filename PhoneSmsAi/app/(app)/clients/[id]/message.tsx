import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { TextInput, Button, Text, HelperText, Chip } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { useClients } from '../../../../contexts/ClientContext';

export default function ComposeMessageScreen() {
  const { id } = useLocalSearchParams();
  const { clients } = useClients();
  const client = clients.find((c) => c.id === id);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  if (!client) {
    return (
      <View style={styles.centered}>
        <Text>Client not found</Text>
        <Button onPress={() => router.back()}>Go Back</Button>
      </View>
    );
  }

  const handleSend = async () => {
    if (!message.trim()) {
      setError('Message cannot be empty');
      return;
    }

    setLoading(true);
    try {
      // TODO: Implement Twilio SMS sending
      console.log('Sending message to:', client.phone, message);
      router.back();
    } catch (err: any) {
      setError(err.message || 'Failed to send message');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text variant="headlineMedium" style={styles.title}>
          Send Message
        </Text>

        <View style={styles.recipientInfo}>
          <Text variant="bodyLarge">To: {client.name}</Text>
          <Chip icon="phone">{client.phone}</Chip>
        </View>

        <TextInput
          label="Message"
          value={message}
          onChangeText={setMessage}
          mode="outlined"
          multiline
          numberOfLines={6}
          style={styles.messageInput}
          placeholder="Type your message here..."
        />

        {error ? (
          <HelperText type="error" visible={!!error}>
            {error}
          </HelperText>
        ) : null}

        <View style={styles.actions}>
          <Button
            mode="outlined"
            onPress={() => router.back()}
            style={styles.button}
          >
            Cancel
          </Button>
          <Button
            mode="contained"
            onPress={handleSend}
            style={styles.button}
            loading={loading}
            disabled={loading || !message.trim()}
          >
            Send Message
          </Button>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 20,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    marginBottom: 20,
    textAlign: 'center',
  },
  recipientInfo: {
    marginBottom: 20,
    gap: 8,
  },
  messageInput: {
    marginBottom: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  button: {
    flex: 1,
  },
});
