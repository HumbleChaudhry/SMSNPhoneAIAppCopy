import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { TextInput, Button, Text, Surface } from 'react-native-paper';
import { purchaseTwilioNumber } from '../../src/services/twilio.service';
import { CountryPicker } from 'react-native-country-codes-picker';
import type { CountryItem } from 'react-native-country-codes-picker/types/Types';

type TwilioNumberRegisterProps = {
  companyId: string;
  onComplete?: (phoneNumber: string) => void;
  onError?: (error: string) => void;
};

export default function TwilioNumberRegister({
  companyId,
  onComplete,
  onError,
}: TwilioNumberRegisterProps) {
  const [areaCode, setAreaCode] = useState('415');
  const [countryCode, setCountryCode] = useState('1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneNumber, setPhoneNumber] = useState<string | null>(null);
  const [showCountryPicker, setShowCountryPicker] = useState(false);

  const handlePurchaseNumber = async () => {
    if (!areaCode.match(/^\d{3}$/)) {
      setError('Please enter a valid 3-digit area code');
      return;
    }

    if (!countryCode.match(/^\d{1,3}$/)) {
      setError('Please enter a valid country code (1-3 digits)');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await purchaseTwilioNumber(
        companyId,
        areaCode,
        countryCode
      );

      if (result.success && result.phoneNumber) {
        setPhoneNumber(result.phoneNumber);
        if (onComplete) {
          onComplete(result.phoneNumber);
        }
      } else {
        const errorMessage = result.error || 'Failed to purchase phone number';
        setError(errorMessage);
        if (onError) {
          onError(errorMessage);
        }
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(errorMessage);
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Choose a Twilio Number</Text>

      {!phoneNumber ? (
        <>
          <Text style={styles.description}>
            Enter your preferred country code and area code to get a Twilio
            number for sending and receiving texts.
          </Text>

          <View style={styles.countryPickerContainer}>
            <TouchableOpacity
              style={styles.countryPickerButton}
              onPress={() => setShowCountryPicker(true)}
            >
              <Text style={styles.countryPickerText}>
                {countryCode
                  ? `Country Code: ${countryCode}`
                  : 'Select Country Code'}
              </Text>
            </TouchableOpacity>

            <CountryPicker
              show={showCountryPicker}
              lang="en"
              pickerButtonOnPress={(item: CountryItem) => {
                setCountryCode(item.dial_code.replace('+', ''));
                setShowCountryPicker(false);
                if (error) setError(null);
              }}
              onBackdropPress={() => setShowCountryPicker(false)}
              style={{
                modal: {
                  height: 500,
                  backgroundColor: 'white',
                },
                flag: {
                  fontSize: 24,
                },
                countryName: {
                  fontSize: 16,
                },
                dialCode: {
                  fontSize: 16,
                },
              }}
            />
          </View>

          <TextInput
            label="Area Code"
            value={areaCode}
            onChangeText={setAreaCode}
            style={styles.input}
            keyboardType="number-pad"
            maxLength={3}
            disabled={loading}
            error={!!error}
          />

          {error && <Text style={styles.errorText}>{error}</Text>}

          <Button
            mode="contained"
            onPress={handlePurchaseNumber}
            loading={loading}
            disabled={loading}
            style={styles.button}
          >
            Purchase Number
          </Button>
        </>
      ) : (
        <Surface style={styles.successContainer}>
          <Text style={styles.successTitle}>Number Assigned!</Text>
          <Text style={styles.phoneNumber}>{phoneNumber}</Text>
          <Text style={styles.successDesc}>
            This number is now associated with your company and will be used for
            all messaging.
          </Text>
        </Surface>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  description: {
    marginBottom: 16,
    color: '#666',
  },
  input: {
    marginBottom: 16,
  },
  countryPickerContainer: {
    width: '100%',
    marginBottom: 16,
  },
  countryPickerButton: {
    width: '100%',
    padding: 15,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 4,
    backgroundColor: '#f9f9f9',
  },
  countryPickerText: {
    fontSize: 16,
    textAlign: 'center',
  },
  button: {
    marginTop: 8,
    backgroundColor: '#8f0b0b',
  },
  errorText: {
    color: '#d32f2f',
    marginBottom: 8,
  },
  successContainer: {
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#e8f5e9',
    marginVertical: 16,
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2e7d32',
    marginBottom: 8,
  },
  phoneNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    marginVertical: 8,
  },
  successDesc: {
    textAlign: 'center',
    color: '#37474f',
  },
});
