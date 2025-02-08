import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import {
  TextInput,
  Button,
  Surface,
  HelperText,
  Snackbar,
} from 'react-native-paper';
import { useRouter } from 'expo-router';
import { sendMessage } from '../services/message.service';

export default function MessageComposition() {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSend = async () => {
    if (!message || !phoneNumber) return;

    setSending(true);
    setError('');
    try {
      await sendMessage({
        to: phoneNumber,
        body: message,
      });
      setShowSuccess(true);
      // Clear form
      setMessage('');
      setPhoneNumber('');
      // Navigate back after short delay
      setTimeout(() => router.back(), 2000);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Failed to send message'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <Surface style={styles.container}>
      <TextInput
        mode="outlined"
        label="Phone Number"
        value={phoneNumber}
        onChangeText={setPhoneNumber}
        keyboardType="phone-pad"
        style={styles.input}
        placeholder="+1234567890"
      />
      <TextInput
        mode="outlined"
        label="Message"
        value={message}
        onChangeText={setMessage}
        multiline
        numberOfLines={4}
        style={styles.input}
      />
      {error ? (
        <HelperText type="error" visible={!!error}>
          {error}
        </HelperText>
      ) : null}
      <Button
        mode="contained"
        onPress={handleSend}
        loading={sending}
        disabled={sending || !message || !phoneNumber}
      >
        Send Message
      </Button>
      <Snackbar
        visible={showSuccess}
        onDismiss={() => setShowSuccess(false)}
        duration={2000}
      >
        Message sent successfully!
      </Snackbar>
    </Surface>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  input: {
    marginBottom: 16,
  },
});
