import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import {
  Text,
  Card,
  Button,
  Dialog,
  Portal,
  Paragraph,
  ActivityIndicator,
} from 'react-native-paper';
import { useCompanyStore } from '../../src/stores/CompanyStore';
import { releaseTwilioNumber } from '../../src/services/twilio.service';
import { useRouter } from 'expo-router';
import { formatPhoneNumber } from '../../utils/phoneFormatter';
import { appColors } from '../../src/theme';

interface TwilioNumberDisplayProps {
  onNumberChange?: () => void;
}

export default function TwilioNumberDisplay({
  onNumberChange,
}: TwilioNumberDisplayProps) {
  const { company } = useCompanyStore();
  const router = useRouter();
  const [showReleaseDialog, setShowReleaseDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [releaseSuccess, setReleaseSuccess] = useState(false);
  const [nextChangeDate, setNextChangeDate] = useState<Date | null>(null);

  const handleRelease = async () => {
    if (!company) return;

    setLoading(true);
    setError(null);

    try {
      const result = await releaseTwilioNumber(company.id);

      if (result.success) {
        setReleaseSuccess(true);
        if (onNumberChange) {
          onNumberChange();
        }
      } else {
        // Check if error contains next available date
        if (
          result.error &&
          result.error.includes('can only be changed once every 3 months')
        ) {
          try {
            // Try to extract the date from the error message
            const dateMatch = result.error.match(
              /nextAvailableDate:\s(.+?)(?=\s|$)/
            );
            if (dateMatch && dateMatch[1]) {
              setNextChangeDate(new Date(dateMatch[1]));
            }
          } catch (e) {
            console.error('Error parsing next available date:', e);
          }
        }
        setError(result.error || 'Failed to release phone number');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'An unexpected error occurred'
      );
    } finally {
      setLoading(false);
      setShowReleaseDialog(false);
    }
  };

  const navigateToNumberRegistration = () => {
    router.push('/settings/twilio-test');
  };

  return (
    <Card style={styles.card}>
      <Card.Content>
        <Text style={styles.label}>Twilio Phone Number</Text>
        {company?.twilio_phone_number ? (
          <>
            <Text style={styles.phoneNumber}>
              {formatPhoneNumber(company.twilio_phone_number)}
            </Text>
            <Text style={styles.description}>
              This is the phone number used to send and receive text messages.
            </Text>
            <TouchableOpacity onPress={() => setShowReleaseDialog(true)}>
              <Text style={styles.changeText}>
                Change number (only once every 3 months)
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.noNumber}>No Twilio number configured</Text>
            <Button
              mode="contained"
              onPress={navigateToNumberRegistration}
              style={styles.registerButton}
            >
              Register a Twilio Number
            </Button>
          </>
        )}

        {error && <Text style={styles.errorText}>{error}</Text>}

        {nextChangeDate && (
          <Text style={styles.nextChangeText}>
            Next available change: {nextChangeDate.toLocaleDateString()}
          </Text>
        )}
      </Card.Content>

      <Portal>
        <Dialog
          visible={showReleaseDialog}
          onDismiss={() => setShowReleaseDialog(false)}
        >
          <Dialog.Title>Release Twilio Number</Dialog.Title>
          <Dialog.Content>
            <Paragraph>
              Are you sure you want to release your current Twilio number? This
              action cannot be undone, and you'll need to register a new number
              afterwards.
            </Paragraph>
            <Paragraph style={styles.warningText}>
              Note: You can only change your Twilio number once every 3 months.
            </Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowReleaseDialog(false)}>Cancel</Button>
            <Button
              onPress={handleRelease}
              loading={loading}
              disabled={loading}
              textColor={appColors.error}
            >
              Release Number
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog
          visible={releaseSuccess}
          onDismiss={() => setReleaseSuccess(false)}
        >
          <Dialog.Title>Number Released</Dialog.Title>
          <Dialog.Content>
            <Paragraph>
              Your Twilio number has been successfully released. Would you like
              to register a new number now?
            </Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setReleaseSuccess(false)}>Not Now</Button>
            <Button
              onPress={() => {
                setReleaseSuccess(false);
                navigateToNumberRegistration();
              }}
              mode="contained"
            >
              Register New Number
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    elevation: 1,
  },
  label: {
    fontSize: 16,
    color: '#666',
    marginBottom: 4,
  },
  phoneNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  changeText: {
    color: appColors.primary,
    marginTop: 8,
    textDecorationLine: 'underline',
  },
  noNumber: {
    fontSize: 16,
    fontStyle: 'italic',
    color: '#999',
    marginBottom: 12,
  },
  registerButton: {
    marginTop: 8,
    backgroundColor: appColors.primary,
  },
  errorText: {
    color: appColors.error,
    marginTop: 8,
  },
  nextChangeText: {
    marginTop: 8,
    color: appColors.warning,
  },
  warningText: {
    color: appColors.warning,
    marginTop: 8,
  },
});
