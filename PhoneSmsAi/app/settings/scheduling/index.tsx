import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { Text, Card, Button, Divider, List, Menu, IconButton, ActivityIndicator, Switch } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from '../../../lib/supabase';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { SchedulingProviderType } from '../../../src/services/SchedulingAdapterService';

interface SchedulingProvider {
  id: string;
  name: string;
  provider_type: string;
  is_active: boolean;
  is_default: boolean;
  config: Record<string, any>;
  field_mapping: Record<string, any>;
}

export default function SchedulingProvidersScreen() {
  const { company } = useCompanyStore();
  const [providers, setProviders] = useState<SchedulingProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuVisible, setMenuVisible] = useState<string | null>(null);
  
  // Load scheduling providers
  useEffect(() => {
    if (company?.id) {
      loadProviders();
    }
  }, [company?.id]);
  
  const loadProviders = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('scheduling_providers')
        .select('*')
        .eq('company_id', company?.id)
        .order('is_default', { ascending: false });
        
      if (error) {
        console.error('Error loading scheduling providers:', error);
        Alert.alert('Error', 'Failed to load scheduling providers');
      } else {
        setProviders(data || []);
      }
    } catch (error) {
      console.error('Error in loadProviders:', error);
      Alert.alert('Error', 'An error occurred while loading scheduling providers');
    } finally {
      setLoading(false);
    }
  };
  
  const addInternalProvider = async () => {
    try {
      // Check if internal provider already exists
      const internalExists = providers.some(p => p.provider_type === 'internal');
      
      if (internalExists) {
        Alert.alert('Already Exists', 'The internal scheduling provider already exists');
        return;
      }
      
      const { error } = await supabase
        .from('scheduling_providers')
        .insert({
          company_id: company?.id,
          name: 'Internal Scheduling System',
          provider_type: 'internal',
          is_active: true,
          is_default: providers.length === 0, // Make default if no other providers
          config: {},
          field_mapping: {}
        });
        
      if (error) {
        console.error('Error adding internal provider:', error);
        Alert.alert('Error', 'Failed to add internal provider');
      } else {
        loadProviders();
      }
    } catch (error) {
      console.error('Error in addInternalProvider:', error);
      Alert.alert('Error', 'An error occurred while adding internal provider');
    }
  };
  
  const toggleProviderActive = async (provider: SchedulingProvider) => {
    try {
      const { error } = await supabase
        .from('scheduling_providers')
        .update({ is_active: !provider.is_active })
        .eq('id', provider.id);
        
      if (error) {
        console.error('Error toggling provider status:', error);
        Alert.alert('Error', 'Failed to update provider status');
      } else {
        loadProviders();
      }
    } catch (error) {
      console.error('Error in toggleProviderActive:', error);
      Alert.alert('Error', 'An error occurred while updating provider status');
    }
  };
  
  const setAsDefault = async (provider: SchedulingProvider) => {
    try {
      // Update all providers to not be default
      await supabase
        .from('scheduling_providers')
        .update({ is_default: false })
        .eq('company_id', company?.id);
        
      // Set this provider as default
      const { error } = await supabase
        .from('scheduling_providers')
        .update({ is_default: true, is_active: true })
        .eq('id', provider.id);
        
      if (error) {
        console.error('Error setting default provider:', error);
        Alert.alert('Error', 'Failed to set default provider');
      } else {
        loadProviders();
      }
    } catch (error) {
      console.error('Error in setAsDefault:', error);
      Alert.alert('Error', 'An error occurred while setting default provider');
    }
  };
  
  const deleteProvider = async (provider: SchedulingProvider) => {
    try {
      // Don't allow deleting the default provider
      if (provider.is_default) {
        Alert.alert('Cannot Delete', 'You cannot delete the default scheduling provider');
        return;
      }
      
      Alert.alert(
        'Confirm Delete',
        `Are you sure you want to delete the "${provider.name}" provider?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              const { error } = await supabase
                .from('scheduling_providers')
                .delete()
                .eq('id', provider.id);
                
              if (error) {
                console.error('Error deleting provider:', error);
                Alert.alert('Error', 'Failed to delete provider');
              } else {
                loadProviders();
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error in deleteProvider:', error);
      Alert.alert('Error', 'An error occurred while deleting provider');
    }
  };
  
  const navigateToEdit = (provider: SchedulingProvider) => {
    router.push(`/settings/scheduling/${provider.id}`);
  };
  
  const navigateToAdd = () => {
    router.push('/settings/scheduling/new');
  };
  
  const navigateToMarketplace = () => {
    router.push('/settings/scheduling/marketplace');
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
      case 'acuity':
        return 'calendar-clock';
      case 'custom_api':
        return 'api';
      default:
        return 'calendar';
    }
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
      case 'acuity':
        return 'Acuity Scheduling';
      case 'custom_api':
        return 'Custom API';
      default:
        return 'Unknown';
    }
  };
  
  return (
    <ScrollView style={styles.container}>
      <Card style={styles.headerCard}>
        <Card.Content>
          <Text variant="headlineMedium">Scheduling Providers</Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Manage your scheduling integrations with external calendar systems
          </Text>
        </Card.Content>
        <Card.Actions style={styles.headerActions}>
          <Button 
            mode="contained"
            icon="shopping"
            onPress={navigateToMarketplace}
          >
            Browse Marketplace
          </Button>
        </Card.Actions>
      </Card>
      
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="large" style={styles.loader} />
        ) : (
          <>
            {providers.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Card.Content>
                  <Text variant="bodyLarge" style={styles.emptyText}>
                    No scheduling providers configured yet
                  </Text>
                  <Text variant="bodyMedium" style={styles.emptySubtext}>
                    Connect with your existing scheduling services through our secure OAuth integration
                  </Text>
                </Card.Content>
                <Card.Actions style={styles.emptyActions}>
                  <Button 
                    mode="contained" 
                    onPress={navigateToMarketplace}
                    icon="shopping"
                    style={styles.marketplaceButton}
                  >
                    Browse Marketplace
                  </Button>
                  <Button 
                    mode="contained" 
                    onPress={addInternalProvider}
                    icon="database"
                    style={styles.internalButton}
                  >
                    Set Up Internal System
                  </Button>
                </Card.Actions>
              </Card>
            ) : (
              <>
                <List.Section>
                  <List.Subheader>Active Providers</List.Subheader>
                  {providers.map(provider => (
                    <List.Item
                      key={provider.id}
                      title={provider.name}
                      description={`${getProviderLabel(provider.provider_type)}${provider.is_default ? ' • Default' : ''}`}
                      left={props => (
                        <View style={styles.leftContainer}>
                          <MaterialCommunityIcons
                            name={getProviderIcon(provider.provider_type)}
                            size={24}
                            color={props.color}
                            style={{marginLeft: 8}}
                          />
                          <Switch
                            value={provider.is_active}
                            onValueChange={() => toggleProviderActive(provider)}
                            style={{transform: [{scale: 0.8}]}}
                          />
                        </View>
                      )}
                      right={props => (
                        <IconButton
                          icon="dots-vertical"
                          onPress={() => setMenuVisible(provider.id)}
                        />
                      )}
                      style={[
                        styles.providerItem,
                        provider.is_default && styles.defaultProvider,
                        !provider.is_active && styles.inactiveProvider
                      ]}
                    />
                  ))}
                </List.Section>
                
                <View style={styles.buttonGroup}>
                  <Button 
                    mode="contained" 
                    icon="shopping" 
                    onPress={navigateToMarketplace}
                    style={styles.marketplaceButton}
                  >
                    Browse Marketplace
                  </Button>
                </View>
              </>
            )}
          </>
        )}
      </View>
      
      {providers.map(provider => (
        <Menu
          key={`menu-${provider.id}`}
          visible={menuVisible === provider.id}
          onDismiss={() => setMenuVisible(null)}
          anchor={{x: 0, y: 0}}
          style={styles.menu}
        >
          <Menu.Item 
            onPress={() => {
              setMenuVisible(null);
              navigateToEdit(provider);
            }} 
            title="Edit" 
            leadingIcon="pencil"
          />
          {!provider.is_default && (
            <Menu.Item 
              onPress={() => {
                setMenuVisible(null);
                setAsDefault(provider);
              }} 
              title="Set as Default" 
              leadingIcon="star"
            />
          )}
          <Menu.Item 
            onPress={() => {
              setMenuVisible(null);
              toggleProviderActive(provider);
            }} 
            title={provider.is_active ? "Deactivate" : "Activate"} 
            leadingIcon={provider.is_active ? "eye-off" : "eye"}
          />
          {!provider.is_default && (
            <Menu.Item 
              onPress={() => {
                setMenuVisible(null);
                deleteProvider(provider);
              }} 
              title="Delete" 
              leadingIcon="delete"
              titleStyle={{color: 'red'}}
            />
          )}
        </Menu>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  headerCard: {
    margin: 16,
    marginBottom: 8,
  },
  headerActions: {
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  subtitle: {
    marginTop: 8,
    opacity: 0.7,
  },
  content: {
    padding: 16,
  },
  loader: {
    marginTop: 40,
  },
  emptyCard: {
    marginBottom: 16,
    padding: 10,
  },
  emptyText: {
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtext: {
    textAlign: 'center',
    opacity: 0.7,
    marginBottom: 16,
  },
  emptyActions: {
    flexDirection: 'column',
    alignItems: 'stretch',
    padding: 16,
  },
  marketplaceButton: {
    marginBottom: 12,
  },
  internalButton: {
    marginBottom: 12,
  },
  providerItem: {
    marginBottom: 8,
    borderRadius: 8,
    backgroundColor: 'white',
  },
  defaultProvider: {
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  inactiveProvider: {
    opacity: 0.6,
  },
  leftContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 80,
  },
  buttonGroup: {
    marginTop: 16,
    flexDirection: 'column',
  },
  menu: {
    position: 'absolute',
    right: 8,
    top: 50,
  },
}); 