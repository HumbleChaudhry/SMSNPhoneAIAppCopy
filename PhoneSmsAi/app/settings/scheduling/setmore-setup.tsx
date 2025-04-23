import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, Linking } from 'react-native';
import { Text, TextInput, Button, Surface, ActivityIndicator, Divider, useTheme } from 'react-native-paper';
import { router } from 'expo-router';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import SetmoreClient from '../../../src/services/scheduling/SetmoreService';
import SchedulingService from '../../../src/services/scheduling/SchedulingService';
import { OAuthProviderType } from '../../../src/services/auth/OAuthTokenManager';

export default function SetmoreSetupScreen() {
  const theme = useTheme();
  const { company } = useCompanyStore();
  const [refreshToken, setRefreshToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [connected, setConnected] = useState(false);
  const [serviceCount, setServiceCount] = useState(0);
  const [staffCount, setStaffCount] = useState(0);

  // Check if already connected
  useEffect(() => {
    if (company?.id) {
      checkConnection();
    }
  }, [company?.id]);

  const checkConnection = async () => {
    try {
      setLoading(true);
      const schedulingService = new SchedulingService(company!.id);
      const providers = await schedulingService.getProviders();
      const setmoreProvider = providers.find(p => p.provider_type === 'setmore' && p.is_active);
      
      if (setmoreProvider) {
        setConnected(true);
        setRefreshToken(setmoreProvider.config?.refreshToken || '');
        
        // Test the connection
        await testConnection(setmoreProvider.config?.refreshToken);
      }
    } catch (error) {
      console.error('Error checking connection:', error);
    } finally {
      setLoading(false);
    }
  };

  const testConnection = async (token: string = refreshToken) => {
    try {
      setTesting(true);
      const setmoreClient = new SetmoreClient(company!.id, token);
      
      // Get services
      const services = await setmoreClient.getServices();
      setServiceCount(services.length);
      
      // Get staff
      const staff = await setmoreClient.getStaff();
      setStaffCount(staff.length);
      
      return true;
    } catch (error) {
      console.error('Error testing connection:', error);
      return false;
    } finally {
      setTesting(false);
    }
  };

  const handleConnect = async () => {
    if (!refreshToken) {
      Alert.alert('Missing Token', 'Please enter your Setmore refresh token');
      return;
    }

    setLoading(true);
    try {
      // Test the connection
      const success = await testConnection();
      if (!success) {
        Alert.alert('Connection Error', 'Could not connect with the provided refresh token. Please check and try again.');
        return;
      }

      // Store the provider in the database
      const schedulingService = new SchedulingService(company!.id);
      const connected = await schedulingService.connectProvider(
        OAuthProviderType.SETMORE,
        { 
          accessToken: 'temporary', 
          refreshToken: refreshToken
        }
      );

      if (connected) {
        setConnected(true);
        Alert.alert('Connected', 'Successfully connected to your Setmore account');
      } else {
        throw new Error('Failed to save provider information');
      }
    } catch (error) {
      console.error('Error connecting to Setmore:', error);
      Alert.alert('Connection Error', error instanceof Error ? error.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      Alert.alert(
        'Disconnect Setmore',
        'Are you sure you want to disconnect your Setmore account?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Disconnect',
            style: 'destructive',
            onPress: async () => {
              setLoading(true);
              const schedulingService = new SchedulingService(company!.id);
              await schedulingService.disconnectProvider(OAuthProviderType.SETMORE);
              setConnected(false);
              setRefreshToken('');
              setServiceCount(0);
              setStaffCount(0);
              setLoading(false);
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error disconnecting Setmore:', error);
      Alert.alert('Error', 'Failed to disconnect Setmore');
      setLoading(false);
    }
  };

  const requestApiAccess = () => {
    Linking.openURL('mailto:api@setmore.com?subject=Setmore API Access Request&body=Hello,\n\nI would like to request access to the Setmore API for integration with my application. Here are my details:\n\nName: \nEmail registered with Setmore: \nPurpose: \n\nThank you!');
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={{ marginTop: 16 }}>Loading Setmore setup...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Surface style={styles.header}>
        <Text variant="headlineMedium">Setmore Integration</Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          Connect your Setmore account to sync appointments, services, and staff
        </Text>
      </Surface>

      {connected ? (
        <Surface style={styles.section}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Connected to Setmore
          </Text>
          <Text variant="bodyMedium" style={{ marginBottom: 12 }}>
            Your Setmore account is connected and ready to use.
          </Text>
          
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text variant="headlineMedium">{serviceCount}</Text>
              <Text variant="bodySmall">Services</Text>
            </View>
            <View style={styles.statItem}>
              <Text variant="headlineMedium">{staffCount}</Text>
              <Text variant="bodySmall">Staff Members</Text>
            </View>
          </View>

          <Divider style={{ marginVertical: 16 }} />

          <Text variant="bodyMedium" style={{ marginBottom: 12 }}>
            If you need to update your refresh token, enter it below and save changes.
          </Text>

          <TextInput
            label="Refresh Token"
            value={refreshToken}
            onChangeText={setRefreshToken}
            mode="outlined"
            style={styles.input}
            disabled={testing}
          />

          <View style={styles.buttonContainer}>
            <Button
              mode="contained"
              onPress={handleConnect}
              loading={testing}
              disabled={testing || !refreshToken}
              style={{ marginRight: 8 }}
            >
              Update Token
            </Button>
            <Button
              mode="outlined"
              onPress={handleDisconnect}
              disabled={testing}
              style={{ borderColor: theme.colors.error, color: theme.colors.error }}
            >
              Disconnect
            </Button>
          </View>
        </Surface>
      ) : (
        <>
          <Surface style={styles.section}>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Connect your Setmore Account
            </Text>
            <Text variant="bodyMedium" style={{ marginBottom: 16 }}>
              To connect your Setmore account, you need a refresh token from Setmore.
            </Text>

            <Text variant="bodyLarge" style={{ marginBottom: 8 }}>Getting your refresh token:</Text>
            <Text variant="bodyMedium" style={{ marginBottom: 4 }}>
              1. Email api@setmore.com requesting API access
            </Text>
            <Text variant="bodyMedium" style={{ marginBottom: 4 }}>
              2. Include your name and email registered with Setmore
            </Text>
            <Text variant="bodyMedium" style={{ marginBottom: 16 }}>
              3. Once approved, Setmore will email you a refresh token
            </Text>

            <Button
              mode="outlined"
              onPress={requestApiAccess}
              style={{ marginBottom: 16 }}
            >
              Request API Access
            </Button>

            <Divider style={{ marginVertical: 16 }} />

            <Text variant="bodyMedium" style={{ marginBottom: 12 }}>
              Once you have your refresh token, enter it below:
            </Text>

            <TextInput
              label="Refresh Token"
              value={refreshToken}
              onChangeText={setRefreshToken}
              mode="outlined"
              style={styles.input}
              disabled={testing}
              placeholder="Example: xxxxxxxx-xxxxxxxx-xxxxxxxx"
            />

            <Button
              mode="contained"
              onPress={handleConnect}
              loading={testing}
              disabled={testing || !refreshToken}
              style={{ marginTop: 16 }}
            >
              Connect Setmore
            </Button>
          </Surface>

          <Surface style={styles.infoSection}>
            <Text variant="titleMedium" style={{ marginBottom: 8 }}>
              About Setmore API Access
            </Text>
            <Text variant="bodyMedium">
              Setmore API access is granted on a case-by-case basis by the Setmore team. 
              Your refresh token is specific to your Setmore account and should be kept secure.
            </Text>
          </Surface>
        </>
      )}

      <Button 
        mode="text" 
        onPress={() => router.back()}
        style={{ marginTop: 16, marginBottom: 24 }}
      >
        Back to Scheduling Settings
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 8,
    elevation: 2,
  },
  subtitle: {
    marginTop: 8,
    opacity: 0.7,
  },
  section: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  infoSection: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
  },
  input: {
    marginBottom: 16,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 16,
  },
  statItem: {
    alignItems: 'center',
  },
}); 