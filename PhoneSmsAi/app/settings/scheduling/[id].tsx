import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { Text, Card, Button, TextInput, Divider, ActivityIndicator, Switch, Avatar } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { supabase } from '../../../lib/supabase';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { SchedulingProviderType } from '../../../src/services/SchedulingAdapterService';

interface SchedulingProvider {
  id: string;
  name: string;
  provider_type: string;
  is_active: boolean;
  is_default: boolean;
  config: {
    connected?: boolean;
    providerName?: string;
    connectionDate?: string;
    apiKey?: string;
    apiEndpoint?: string;
  };
  field_mapping: Record<string, any>;
}

export default function EditProviderScreen() {
  const { company } = useCompanyStore();
  const { id } = useLocalSearchParams();
  const [provider, setProvider] = useState<SchedulingProvider | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [isActive, setIsActive] = useState(true);
  
  useEffect(() => {
    if (company?.id && id) {
      loadProvider();
    }
  }, [company?.id, id]);
  
  const loadProvider = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('scheduling_providers')
        .select('*')
        .eq('id', id)
        .single();
        
      if (error) {
        console.error('Error loading provider:', error);
        Alert.alert('Error', 'Failed to load provider details');
        router.back();
      } else if (data) {
        setProvider(data);
        setName(data.name);
        setIsActive(data.is_active);
      }
    } catch (error) {
      console.error('Error in loadProvider:', error);
      Alert.alert('Error', 'An error occurred while loading provider details');
    } finally {
      setLoading(false);
    }
  };
  
  const handleSave = async () => {
    setSaving(true);
    try {
      // Basic validation
      if (!name.trim()) {
        Alert.alert('Validation Error', 'Provider name is required');
        return;
      }
      
      const { error } = await supabase
        .from('scheduling_providers')
        .update({
          name,
          is_active: isActive,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);
        
      if (error) {
        console.error('Error saving provider:', error);
        Alert.alert('Error', 'Failed to save provider');
      } else {
        Alert.alert('Success', 'Provider updated successfully');
        router.push('/settings/scheduling');
      }
    } catch (error) {
      console.error('Error in handleSave:', error);
      Alert.alert('Error', 'An error occurred while saving provider');
    } finally {
      setSaving(false);
    }
  };

  const handleDisconnect = async () => {
    Alert.alert(
      'Confirm Disconnect',
      'Are you sure you want to disconnect this account? All scheduled appointments will still be accessible in the external system.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Disconnect', 
          style: 'destructive',
          onPress: async () => {
            try {
              setSaving(true);
              // Make a copy of the config and update the connected status
              const newConfig = { ...provider?.config, connected: false };
              
              const { error } = await supabase
                .from('scheduling_providers')
                .update({
                  config: newConfig,
                  updated_at: new Date().toISOString()
                })
                .eq('id', id);
                
              if (error) {
                console.error('Error disconnecting account:', error);
                Alert.alert('Error', 'Failed to disconnect account');
              } else {
                Alert.alert('Success', 'Account disconnected successfully');
                loadProvider();
              }
            } catch (error) {
              console.error('Error in handleDisconnect:', error);
              Alert.alert('Error', 'An error occurred while disconnecting account');
            } finally {
              setSaving(false);
            }
          }
        }
      ]
    );
  };
  
  const getProviderLabel = (providerType: string) => {
    switch (providerType) {
      case 'internal':
        return 'Internal System';
      case 'google_calendar':
        return 'Google Calendar';
      case 'microsoft_outlook':
        return 'Microsoft Outlook';
      case 'calendly':
        return 'Calendly';
      default:
        return 'Scheduling Provider';
    }
  };

  const getProviderIcon = (providerType: string) => {
    switch (providerType) {
      case 'internal':
        return 'database';
      case 'google_calendar':
        return 'google';
      case 'microsoft_outlook':
        return 'microsoft';
      case 'calendly':
        return 'calendar-check';
      default:
        return 'calendar';
    }
  };
  
  // Check if provider is connected based on config
  const isConnected = provider?.config?.connected === true;
  // Get connection info from config
  const accountName = provider?.config?.providerName || provider?.name || 'Connected Account';
  const connectionDate = provider?.config?.connectionDate ? 
    new Date(provider.config.connectionDate).toLocaleString() : 
    'Unknown date';
  
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>Loading provider details...</Text>
      </View>
    );
  }
  
  return (
    <ScrollView style={styles.container}>
      <Card style={styles.headerCard}>
        <Card.Content>
          <Text variant="headlineMedium">Edit Scheduling Provider</Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Manage your connection to {provider?.provider_type ? getProviderLabel(provider.provider_type) : 'your scheduling system'}
          </Text>
        </Card.Content>
      </Card>
      
      <View style={styles.content}>
        <TextInput
          label="Provider Name"
          value={name}
          onChangeText={setName}
          style={styles.input}
        />
        
        <View style={styles.switchContainer}>
          <Text>Active</Text>
          <Switch value={isActive} onValueChange={setIsActive} />
        </View>
        
        <Divider style={styles.divider} />
        
        <View style={styles.accountContainer}>
          <Avatar.Icon 
            size={50} 
            icon={provider?.provider_type ? getProviderIcon(provider.provider_type) : 'calendar'} 
            style={styles.accountIcon}
          />
          
          {isConnected ? (
            <View style={styles.accountInfo}>
              <Text variant="titleMedium">{accountName}</Text>
              <Text variant="bodyMedium">Connected on {connectionDate}</Text>
              <Button 
                mode="outlined" 
                onPress={handleDisconnect}
                icon="link-off" 
                style={styles.disconnectButton}
                textColor="red"
              >
                Disconnect Account
              </Button>
            </View>
          ) : (
            <View style={styles.accountInfo}>
              <Text variant="titleMedium">Not Connected</Text>
              <Text variant="bodyMedium">This provider is not connected to an external account</Text>
              <Button 
                mode="contained" 
                onPress={() => router.push('/settings/scheduling/marketplace')}
                icon="link" 
                style={styles.connectButton}
              >
                Connect Account
              </Button>
            </View>
          )}
        </View>
        
        <View style={styles.buttonContainer}>
          <Button
            mode="outlined"
            onPress={() => router.back()}
            style={styles.button}
          >
            Cancel
          </Button>
          <Button
            mode="contained"
            onPress={handleSave}
            style={styles.button}
            loading={saving}
            disabled={saving}
          >
            Save Changes
          </Button>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 16,
  },
  headerCard: {
    margin: 16,
    marginBottom: 8,
  },
  subtitle: {
    marginTop: 8,
    opacity: 0.7,
  },
  content: {
    padding: 16,
  },
  input: {
    marginBottom: 16,
    backgroundColor: 'white',
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  divider: {
    marginVertical: 16,
  },
  accountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  accountIcon: {
    marginRight: 16,
  },
  accountInfo: {
    flex: 1,
  },
  connectButton: {
    marginTop: 16,
    alignSelf: 'flex-start',
  },
  disconnectButton: {
    marginTop: 16,
    alignSelf: 'flex-start',
    borderColor: 'red',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  button: {
    flex: 1,
    marginHorizontal: 8,
  },
}); 