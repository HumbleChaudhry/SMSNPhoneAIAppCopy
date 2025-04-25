import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Divider,
  IconButton,
  Portal,
  Dialog,
  Paragraph,
} from 'react-native-paper';
import { useRouter } from 'expo-router';
import { sendSMS } from '../../src/services/twilio.service';
import { useCompanyStore } from '../../src/stores/CompanyStore';
import TwilioNumberRegister from '../components/TwilioNumberRegister';
import { appColors } from '../../src/theme';
import { formatPhoneNumber } from '../../utils/phoneFormatter';

// Default test number if no company number is available
const DEFAULT_TEST_NUMBER = '+18005551234';

const TwilioTestScreen = () => {
  const router = useRouter();
  const { company, refreshCompany } = useCompanyStore();
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState<string | null>(null);

  useEffect(() => {
    if (company?.twilio_phone_number) {
      setPhoneNumber(company.twilio_phone_number);
    }
  }, [company]);

  const handleTestSend = async () => {
    try {
      setLoading(true);
      setStatus('Sending...');
      if (!message.trim()) {
        setStatus('Please enter a message first');
        return;
      }

      console.log('Sending message:', message);

      const targetNumber = phoneNumber || DEFAULT_TEST_NUMBER;

      const result = await sendSMS(targetNumber, message);

      if (result.success) {
        setStatus(`Success! Message sent: "${message}"`);
      } else {
        setStatus(`Error: ${result.error || 'Unknown error'}`);
      }
    } catch (error) {
      setStatus(
        `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleNumberRegistered = async (newPhoneNumber: string) => {
    setPhoneNumber(newPhoneNumber);
    setShowSuccess(true);

    // Refresh company data to reflect the new number
    if (company) {
      try {
        await refreshCompany(company.id);
      } catch (error) {
        console.error('Error refreshing company:', error);
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton
          icon="arrow-left"
          onPress={() => router.back()}
          iconColor="#8F0B0B"
        />
        <Text variant="headlineMedium">Twilio Integration</Text>
      </View>

      <ScrollView style={styles.scrollContainer}>
        {/* Twilio Number Registration or Display */}
        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Twilio Phone Number
          </Text>

          {phoneNumber ? (
            <View style={styles.phoneNumberContainer}>
              <Text style={styles.phoneNumberText}>
                Current phone number: {formatPhoneNumber(phoneNumber)}
              </Text>
              <Text style={styles.phoneInfoText}>
                This number is used to send and receive text messages with your
                customers.
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.noNumberText}>
                No Twilio phone number configured. Register one below.
              </Text>
              {company && (
                <TwilioNumberRegister
                  companyId={company.id}
                  onComplete={handleNumberRegistered}
                  onError={(error) => setStatus(`Error: ${error}`)}
                />
              )}
            </>
          )}
        </View>

        <Divider style={styles.divider} />

        {/* Test SMS Sending */}
        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Test SMS Sending
          </Text>

          <TextInput
            style={styles.input}
            value={message}
            onChangeText={setMessage}
            placeholder="Enter test message"
            multiline
            mode="outlined"
            disabled={loading}
          />

          <Button
            mode="contained"
            onPress={handleTestSend}
            loading={loading}
            disabled={loading || !message.trim()}
            style={styles.button}
          >
            Send Test SMS
          </Button>

          {status ? <Text style={styles.status}>{status}</Text> : null}
        </View>
      </ScrollView>

      <Portal>
        <Dialog visible={showSuccess} onDismiss={() => setShowSuccess(false)}>
          <Dialog.Title>Phone Number Registered</Dialog.Title>
          <Dialog.Content>
            <Paragraph>
              Your Twilio phone number has been successfully registered:{' '}
              {formatPhoneNumber(phoneNumber || '')}
            </Paragraph>
            <Paragraph>
              You can now use this number to send and receive SMS messages.
            </Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowSuccess(false)}>OK</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    elevation: 2,
  },
  scrollContainer: {
    flex: 1,
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    marginBottom: 16,
    fontWeight: 'bold',
  },
  input: {
    marginBottom: 20,
    minHeight: 100,
    maxHeight: 150,
  },
  button: {
    marginBottom: 16,
    backgroundColor: appColors.primary,
  },
  status: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f5f5f5',
    borderRadius: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  phoneNumberContainer: {
    marginBottom: 16,
  },
  phoneNumberText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  phoneInfoText: {
    color: '#666',
  },
  noNumberText: {
    fontSize: 16,
    fontStyle: 'italic',
    color: '#666',
    marginBottom: 16,
  },
});

export default TwilioTestScreen;
