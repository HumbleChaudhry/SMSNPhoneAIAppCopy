import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useCallStore } from '../src/stores/CallStore';
import { useCompanyStore } from '../src/stores/CompanyStore';
import { Stack } from 'expo-router';
import { Appbar, FAB, Portal } from 'react-native-paper';
import Keypad from './components/call/Keypad';
import CallScreen from './components/call/CallScreen';
import { appColors } from '../src/theme';

export default function DialScreen() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [showCallModal, setShowCallModal] = useState(false);
  const { makeCall, isCallActive, resetCallState } = useCallStore();
  const { company } = useCompanyStore();

  const handleDigitPress = (digit: string) => {
    setPhoneNumber((prevNumber) => prevNumber + digit);
  };

  const handleDeletePress = () => {
    setPhoneNumber((prevNumber) => prevNumber.slice(0, -1));
  };

  const handleCall = async () => {
    // Format phone number
    if (!phoneNumber || phoneNumber.length < 7) return;

    const cleanNumber = phoneNumber.replace(/\D/g, '');
    const formattedNumber =
      cleanNumber.length === 10
        ? `+1${cleanNumber}`
        : cleanNumber.startsWith('1') && cleanNumber.length === 11
        ? `+${cleanNumber}`
        : `+1${cleanNumber}`;

    // Make the call
    const success = await makeCall(formattedNumber, undefined, company?.id);

    if (success) {
      setShowCallModal(true);
    }
  };

  const handleDismissCallModal = () => {
    setShowCallModal(false);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: 'Phone',
          headerStyle: {
            backgroundColor: appColors.primary,
          },
          headerTintColor: '#fff',
        }}
      />

      <View style={styles.phoneNumberContainer}>
        <TextInput
          style={styles.phoneNumberInput}
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
          placeholder="Enter phone number"
          placeholderTextColor="#999"
          editable={false}
        />

        <TouchableOpacity
          onPress={handleDeletePress}
          style={styles.deleteButton}
        >
          <Text style={styles.deleteIcon}>⌫</Text>
        </TouchableOpacity>
      </View>

      <Keypad onDigitPress={handleDigitPress} />

      <FAB
        icon="phone"
        style={styles.callButton}
        onPress={handleCall}
        disabled={!phoneNumber || phoneNumber.length < 7}
        color="#fff"
      />

      <CallScreen
        visible={showCallModal || isCallActive}
        onDismiss={handleDismissCallModal}
        fromNumber={''} // Using the app's company number
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
  },
  phoneNumberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  phoneNumberInput: {
    flex: 1,
    fontSize: 24,
    padding: 8,
  },
  deleteButton: {
    padding: 8,
  },
  deleteIcon: {
    fontSize: 24,
    color: '#666',
  },
  callButton: {
    position: 'absolute',
    margin: 16,
    right: 16,
    bottom: 16,
    backgroundColor: appColors.primary,
  },
});
