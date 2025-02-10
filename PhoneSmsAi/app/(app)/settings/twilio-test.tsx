import React, { useState } from 'react';
import { View, TextInput, Button, Text, StyleSheet } from 'react-native';
import { sendSMS } from '../../../src/services/twilio.service';
import { EXPO_PUBLIC_TWILIO_TEST_PHONE_NUMBER } from '@env';

const TwilioTestScreen = () => {
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');

  const handleTestSend = async () => {
    try {
      setStatus('Sending...');
      if (!message.trim()) {
        setStatus('Please enter a message first');
        return;
      }
      
      console.log('Sending message:', message);
      
      const result = await sendSMS(
        EXPO_PUBLIC_TWILIO_TEST_PHONE_NUMBER,
        message
      );
      
      if (result.success) {
        setStatus(`Success! Message sent: "${message}"`);
      } else {
        setStatus('Message sent but status unclear');
      }
    } catch (error) {
      setStatus(`Error: ${error.message}`);
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        value={message}
        onChangeText={setMessage}
        placeholder="Enter test message"
        multiline
      />
      <Button title="Send Test SMS" onPress={handleTestSend} />
      <Text style={styles.status}>{status}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    marginBottom: 20,
    borderRadius: 5,
    height: 100,
    textAlignVertical: 'top',
  },
  status: {
    marginTop: 20,
  },
});

export default TwilioTestScreen;
