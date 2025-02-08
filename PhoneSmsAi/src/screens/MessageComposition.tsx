import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import {
  TextInput,
  Button,
  Surface,
  HelperText,
  Snackbar,
  Portal,
  Dialog,
} from 'react-native-paper';
import { useRouter } from 'expo-router';
import { sendMessage } from '../services/message.service';
import { useCompanyStore } from '../stores/CompanyStore';

export default function MessageComposition() {
  const router = useRouter();
  const company = useCompanyStore((state) => state.company);
  const [message, setMessage] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [showCompanyDialog, setShowCompanyDialog] = useState(false);

  useEffect(() => {
    if (!company) {
      setShowCompanyDialog(true);
    }
  }, [company]);

  const handleSend = async () => {
    if (!message || !phoneNumber) return;
    if (!company) {
      setShowCompanyDialog(true);
      return;
    }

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
    <>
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

      <Portal>
        <Dialog visible={showCompanyDialog} onDismiss={() => router.back()}>
          <Dialog.Title>Company Profile Required</Dialog.Title>
          <Dialog.Content>
            <HelperText type="info">
              You need to set up your company profile before sending messages.
            </HelperText>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              onPress={() => {
                setShowCompanyDialog(false);
                router.push('/(app)/settings/company');
              }}
            >
              Set Up Company
            </Button>
            <Button onPress={() => router.back()}>Cancel</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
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
