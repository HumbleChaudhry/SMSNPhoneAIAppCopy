import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import {
  TextInput,
  Button,
  Text,
  Surface,
  Card,
  Divider,
  Searchbar,
} from 'react-native-paper';
import {
  purchaseTwilioNumber,
  getAvailableTwilioNumbers,
} from '../../src/services/twilio.service';
import { CountryPicker } from 'react-native-country-codes-picker';
import type { CountryItem } from 'react-native-country-codes-picker/types/Types';

type TwilioNumberRegisterProps = {
  companyId: string;
  onComplete?: (phoneNumber: string) => void;
  onError?: (error: string) => void;
};

interface AvailableNumber {
  phoneNumber: string;
  friendlyName: string;
  locality?: string;
  region?: string;
}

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
  const [searchingNumbers, setSearchingNumbers] = useState(false);
  const [availableNumbers, setAvailableNumbers] = useState<AvailableNumber[]>(
    []
  );
  const [selectedNumber, setSelectedNumber] = useState<string | null>(null);

  // Function to search for available numbers
  const handleSearchNumbers = async () => {
    if (!areaCode.match(/^\d{3}$/)) {
      setError('Please enter a valid 3-digit area code');
      return;
    }

    if (!countryCode.match(/^\d{1,3}$/)) {
      setError('Please enter a valid country code (1-3 digits)');
      return;
    }

    try {
      setSearchingNumbers(true);
      setError(null);
      setAvailableNumbers([]);

      const result = await getAvailableTwilioNumbers(
        companyId,
        areaCode,
        countryCode
      );

      if (result.success && result.availableNumbers) {
        setAvailableNumbers(result.availableNumbers);
        if (result.availableNumbers.length === 0) {
          setError(
            `No numbers available with area code ${areaCode}. Try a different area code.`
          );
        } else {
          // Auto-select the first number
          setSelectedNumber(result.availableNumbers[0].phoneNumber);
        }
      } else if (result.existingNumber) {
        // Company already has a number
        setPhoneNumber(result.existingNumber);
        if (onComplete) {
          onComplete(result.existingNumber);
        }
      } else {
        const errorMessage =
          result.error || 'Failed to find available phone numbers';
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
      setSearchingNumbers(false);
    }
  };

  // Function to purchase the selected number
  const handlePurchaseNumber = async () => {
    if (!selectedNumber) {
      setError('Please select a phone number first');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await purchaseTwilioNumber(
        companyId,
        areaCode,
        countryCode,
        selectedNumber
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

  const renderNumberItem = ({ item }: { item: AvailableNumber }) => (
    <Card
      style={[
        styles.numberCard,
        selectedNumber === item.phoneNumber && styles.selectedCard,
      ]}
      onPress={() => setSelectedNumber(item.phoneNumber)}
    >
      <Card.Content>
        <Text style={styles.phoneNumberText}>{item.friendlyName}</Text>
        {(item.locality || item.region) && (
          <Text style={styles.locationText}>
            {[item.locality, item.region].filter(Boolean).join(', ')}
          </Text>
        )}
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Choose a Twilio Number</Text>

      {!phoneNumber ? (
        <>
          <Text style={styles.description}>
            Enter your preferred country code and area code to search for
            available Twilio numbers for sending and receiving texts.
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
            disabled={loading || searchingNumbers}
            error={!!error}
          />

          {error && <Text style={styles.errorText}>{error}</Text>}

          {!availableNumbers.length ? (
            <Button
              mode="contained"
              onPress={handleSearchNumbers}
              loading={searchingNumbers}
              disabled={searchingNumbers || loading}
              style={styles.button}
            >
              Search Available Numbers
            </Button>
          ) : (
            <>
              <Divider style={styles.divider} />
              <Text style={styles.sectionTitle}>Available Numbers</Text>
              <Text style={styles.sectionDesc}>
                Select a phone number from the list below:
              </Text>

              <FlatList
                data={availableNumbers}
                renderItem={renderNumberItem}
                keyExtractor={(item) => item.phoneNumber}
                style={styles.numbersList}
                contentContainerStyle={styles.numbersListContent}
              />

              <View style={styles.buttonsContainer}>
                <Button
                  mode="outlined"
                  onPress={handleSearchNumbers}
                  disabled={searchingNumbers || loading}
                  style={styles.buttonSecondary}
                >
                  Search Again
                </Button>

                <Button
                  mode="contained"
                  onPress={handlePurchaseNumber}
                  loading={loading}
                  disabled={loading || searchingNumbers || !selectedNumber}
                  style={styles.button}
                >
                  Purchase Selected Number
                </Button>
              </View>
            </>
          )}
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

      {(searchingNumbers || loading) && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#8f0b0b" />
          <Text style={styles.loadingText}>
            {searchingNumbers
              ? 'Searching for numbers...'
              : 'Purchasing number...'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    position: 'relative',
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
  buttonSecondary: {
    marginTop: 8,
    borderColor: '#8f0b0b',
    marginRight: 8,
  },
  errorText: {
    color: '#d32f2f',
    marginBottom: 8,
  },
  divider: {
    marginVertical: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sectionDesc: {
    marginBottom: 16,
    color: '#666',
  },
  numbersList: {
    maxHeight: 300,
  },
  numbersListContent: {
    paddingBottom: 16,
  },
  numberCard: {
    marginBottom: 8,
    backgroundColor: '#ffffff',
  },
  selectedCard: {
    backgroundColor: '#f1f8e9',
    borderColor: '#2e7d32',
    borderWidth: 1,
  },
  phoneNumberText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  locationText: {
    fontSize: 14,
    color: '#666',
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
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#333',
  },
});
