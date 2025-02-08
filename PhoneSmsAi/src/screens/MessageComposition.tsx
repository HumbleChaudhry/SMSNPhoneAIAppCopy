import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { TextInput, Button, Surface } from 'react-native-paper';
import { testTwilioSetup } from '../services/twilio.service';

export default function MessageComposition() {
  const [message, setMessage] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!message || !phoneNumber) return;

    setSending(true);
    try {
      // We'll update this to use a new send message function
      await testTwilioSetup();
      // Show success message
    } catch (error) {
      // Show error message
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
      <Button
        mode="contained"
        onPress={handleSend}
        loading={sending}
        disabled={sending || !message || !phoneNumber}
      >
        Send Message
      </Button>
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
