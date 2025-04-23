import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Linking } from 'react-native';
import { Text, Button, Surface, Switch, List, Divider } from 'react-native-paper';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';

// Storage keys
const DATA_COLLECTION_KEY = 'privacy_data_collection';
const BIOMETRIC_AUTH_KEY = 'privacy_biometric_auth';
const APP_LOCK_KEY = 'privacy_app_lock';

export default function PrivacySecurityScreen() {
  const router = useRouter();
  const [dataCollection, setDataCollection] = useState(true);
  const [biometricAuth, setBiometricAuth] = useState(false);
  const [appLock, setAppLock] = useState(false);
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);

  // Load saved preferences on mount
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const dataCollectionValue = await AsyncStorage.getItem(DATA_COLLECTION_KEY);
        if (dataCollectionValue !== null) {
          setDataCollection(dataCollectionValue === 'true');
        }

        const biometricAuthValue = await AsyncStorage.getItem(BIOMETRIC_AUTH_KEY);
        if (biometricAuthValue !== null) {
          setBiometricAuth(biometricAuthValue === 'true');
        }

        const appLockValue = await AsyncStorage.getItem(APP_LOCK_KEY);
        if (appLockValue !== null) {
          setAppLock(appLockValue === 'true');
        }

        // Check if biometric authentication is available
        const compatible = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        setBiometricsAvailable(compatible && enrolled);
      } catch (error) {
        console.error('Failed to load privacy preferences:', error);
      }
    };

    loadPreferences();
  }, []);

  // Save preferences when they change
  const savePreference = async (key: string, value: boolean) => {
    try {
      await AsyncStorage.setItem(key, value.toString());
    } catch (error) {
      console.error(`Failed to save ${key} preference:`, error);
    }
  };

  const handleDataCollectionChange = (value: boolean) => {
    setDataCollection(value);
    savePreference(DATA_COLLECTION_KEY, value);
  };

  const handleBiometricAuthChange = (value: boolean) => {
    setBiometricAuth(value);
    savePreference(BIOMETRIC_AUTH_KEY, value);
  };

  const handleAppLockChange = (value: boolean) => {
    setAppLock(value);
    savePreference(APP_LOCK_KEY, value);
  };

  return (
    <Surface style={styles.container}>
      <View style={styles.header}>
        <Button 
          icon="arrow-left" 
          mode="text" 
          onPress={() => router.back()}
          style={styles.backButton}
          textColor="#8F0B0B"
        >
          Back
        </Button>
        <Text variant="headlineMedium" style={styles.title}>Privacy & Security</Text>
        <View style={{width: 50}} />
      </View>
      
      <ScrollView style={styles.scrollContainer}>
        <List.Section>
          <List.Subheader style={styles.subheader}>DATA PRIVACY</List.Subheader>
          <Surface style={styles.settingsGroup}>
            <List.Item
              title="Usage Data Collection"
              description="Allow anonymous usage data to help improve the app"
              left={props => <List.Icon {...props} icon="chart-bar" color="#8F0B0B" />}
              right={() => <Switch 
                value={dataCollection} 
                onValueChange={handleDataCollectionChange} 
                color="#8F0B0B" 
              />}
            />
            <Divider />
            <List.Item
              title="Delete All App Data"
              description="Permanently delete all your data from our servers"
              left={props => <List.Icon {...props} icon="delete" color="#8F0B0B" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => {
                // This would open a confirmation dialog before actually deleting data
                // Implementation would depend on your specific data deletion workflow
              }}
            />
          </Surface>
        </List.Section>
        
        <List.Section>
          <List.Subheader style={styles.subheader}>SECURITY</List.Subheader>
          <Surface style={styles.settingsGroup}>
            <List.Item
              title="Biometric Authentication"
              description={biometricsAvailable ? 
                "Use fingerprint or face ID to sign in" : 
                "No biometric authentication available on this device"}
              left={props => <List.Icon {...props} icon="fingerprint" color="#8F0B0B" />}
              right={() => <Switch 
                value={biometricAuth} 
                onValueChange={handleBiometricAuthChange} 
                color="#8F0B0B" 
                disabled={!biometricsAvailable}
              />}
            />
            <Divider />
            <List.Item
              title="App Lock"
              description="Require authentication when app is reopened"
              left={props => <List.Icon {...props} icon="lock" color="#8F0B0B" />}
              right={() => <Switch 
                value={appLock} 
                onValueChange={handleAppLockChange} 
                color="#8F0B0B" 
              />}
            />
          </Surface>
        </List.Section>
        
        <List.Section>
          <List.Subheader style={styles.subheader}>LEGAL</List.Subheader>
          <Surface style={styles.settingsGroup}>
            <List.Item
              title="Privacy Policy"
              description="Read our privacy policy"
              left={props => <List.Icon {...props} icon="file-document" color="#8F0B0B" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => {
                // Navigate to privacy policy on the homepage
                Linking.openURL('https://clientcomm.app/privacy');
              }}
            />
            <Divider />
            <List.Item
              title="Terms of Service"
              description="Read our terms of service"
              left={props => <List.Icon {...props} icon="gavel" color="#8F0B0B" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => {
                // Navigate to terms of service on the homepage
                Linking.openURL('https://clientcomm.app/terms');
              }}
            />
          </Surface>
        </List.Section>
      </ScrollView>
    </Surface>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  title: {
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  backButton: {
    marginLeft: -8,
  },
  scrollContainer: {
    flex: 1,
  },
  subheader: {
    color: '#8F0B0B',
    fontWeight: 'bold',
  },
  settingsGroup: {
    marginHorizontal: 16,
    borderRadius: 10,
    marginBottom: 20,
    elevation: 2,
    overflow: 'hidden',
  },
}); 