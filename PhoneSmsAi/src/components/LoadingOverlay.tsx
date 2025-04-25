import React from 'react';
import { View, StyleSheet, Modal, ActivityIndicator, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCompanySwitch } from '../contexts/CompanySwitchContext';

interface LoadingOverlayProps {
  message?: string;
}

export const LoadingOverlay = ({
  message = 'Loading company...',
}: LoadingOverlayProps) => {
  const { isSwitchingCompany } = useCompanySwitch();

  if (!isSwitchingCompany) return null;

  return (
    <Modal transparent visible={isSwitchingCompany} animationType="fade">
      <View style={styles.container}>
        <View style={styles.loadingBox}>
          <View style={styles.logoContainer}>
            <MaterialCommunityIcons
              name="message-text"
              size={50}
              color="#8F0B0B"
            />
          </View>
          <ActivityIndicator
            size="large"
            color="#8F0B0B"
            style={styles.spinner}
          />
          <Text style={styles.loadingText}>{message}</Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingBox: {
    backgroundColor: 'white',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  spinner: {
    marginBottom: 12,
  },
  loadingText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
  },
});
