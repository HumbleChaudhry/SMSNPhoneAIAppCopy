import React, { useState, useEffect } from 'react';
import { View, ScrollView, Image, StyleSheet, Alert, Linking, Platform } from 'react-native';
import { Text, Card, Button, ActivityIndicator, Divider, List, useTheme } from 'react-native-paper';
import { router } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { supabase } from '../../../lib/supabase';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { initiateOAuth } from '../../../src/utils/oauthUtils';
import { OAuthProviderType } from '../../../src/services/auth/OAuthTokenManager';
import SchedulingService, { SchedulingProviderType } from '../../../src/services/scheduling/SchedulingService';
import { EXPO_PUBLIC_SETMORE_REFRESH_TOKEN } from '@env';

interface ProviderInfo {
  id: string;
  name: string;
  description: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  providerType: OAuthProviderType;
  connected: boolean;
  loading: boolean;
  isComingSoon: boolean;
}

export default function SchedulingMarketplace() {
  const theme = useTheme();
  const { user } = useAuth();
  const { company } = useCompanyStore();
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (company?.id) {
      loadProviders();
    }
  }, [company?.id]);

  const loadProviders = async () => {
    try {
      setLoading(true);
      
      // Get existing providers from database
      const schedulingService = new SchedulingService(company!.id);
      const existingProviders = await schedulingService.getProviders();
      
      // Define available providers
      const availableProviders: ProviderInfo[] = [
        {
          id: 'google_calendar',
          name: 'Google Calendar',
          description: 'Connect your Google Calendar to sync events and availability.',
          icon: 'google',
          providerType: OAuthProviderType.GOOGLE_CALENDAR,
          connected: false,
          loading: false,
          isComingSoon: false
        },
        {
          id: 'setmore',
          name: 'Setmore',
          description: 'Connect your Setmore scheduling account.',
          icon: 'calendar-clock',
          providerType: OAuthProviderType.SETMORE,
          connected: false,
          loading: false,
          isComingSoon: false
        },
        {
          id: 'squire',
          name: 'Squire (Coming Soon)',
          description: 'Connect your Squire appointment system.',
          icon: 'calendar-account',
          providerType: OAuthProviderType.SQUIRE,
          connected: false,
          loading: false,
          isComingSoon: true
        },
        // Coming soon providers
        {
          id: 'outlook',
          name: 'Microsoft Outlook (Coming Soon)',
          description: 'Connect your Outlook or Microsoft 365 calendar for scheduling.',
          icon: 'microsoft',
          providerType: OAuthProviderType.OUTLOOK,
          connected: false,
          loading: false,
          isComingSoon: true
        },
        {
          id: 'calendly',
          name: 'Calendly (Coming Soon)',
          description: 'Integrate with your existing Calendly account for bookings.',
          icon: 'calendar-check',
          providerType: OAuthProviderType.CALENDLY,
          connected: false,
          loading: false,
          isComingSoon: true
        },
        {
          id: 'square',
          name: 'Square Appointments (Coming Soon)',
          description: 'Sync with your Square appointment calendar.',
          icon: 'square',
          providerType: OAuthProviderType.SQUARE,
          connected: false,
          loading: false,
          isComingSoon: true
        }
      ];
      
      // Update connection status based on existing providers
      availableProviders.forEach(provider => {
        const existingProvider = existingProviders.find(p => 
          p.provider_type === `${provider.id}` && p.is_active
        );
        
        if (existingProvider) {
          provider.connected = existingProvider.config?.connected || false;
        }
      });
      
      setProviders(availableProviders);
    } catch (error) {
      console.error('Error loading providers:', error);
      Alert.alert('Error', 'Failed to load scheduling providers');
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async (provider: ProviderInfo) => {
    try {
      // Set loading state for this provider
      setProviders(prevProviders => 
        prevProviders.map(p => 
          p.id === provider.id ? { ...p, loading: true } : p
        )
      );
      
      console.log(`Connecting to ${provider.name}...`);
      
      // Special case for Setmore which requires user setup
      if (provider.id === 'setmore') {
        // Redirect to Setmore setup page
        router.push('/settings/scheduling/setmore-setup');
        return;
      }
      
      // For Android, always use direct mode for Google Calendar 
      const useDirectMode = Platform.OS === 'android' && provider.providerType === OAuthProviderType.GOOGLE_CALENDAR;
      
      // Initiate OAuth flow with appropriate mode
      const result = await initiateOAuth(provider.providerType, company!.id, useDirectMode);
      
      if (result.success) {
        // Update provider status
        setProviders(prevProviders => 
          prevProviders.map(p => 
            p.id === provider.id ? { ...p, connected: true, loading: false } : p
          )
        );
        
        Alert.alert(
          'Connection Successful',
          `${provider.name} connected successfully.`
        );
      } else {
        // Only show alternative option for non-Android or non-Google Calendar
        if (!useDirectMode && (result.error?.includes('Access blocked') || result.error?.includes('invalid_request'))) {
          Alert.alert(
            'Connection Failed',
            `The first attempt to connect failed. Would you like to try an alternative connection method?`,
            [
              {
                text: 'Cancel',
                style: 'cancel',
                onPress: () => {
                  // Reset loading state
                  setProviders(prevProviders => 
                    prevProviders.map(p => 
                      p.id === provider.id ? { ...p, loading: false } : p
                    )
                  );
                }
              },
              {
                text: 'Try Direct Mode',
                onPress: async () => {
                  try {
                    // Try again with direct mode (no proxy)
                    const directResult = await initiateOAuth(provider.providerType, company!.id, true);
                    
                    if (directResult.success) {
                      // Update provider status
                      setProviders(prevProviders => 
                        prevProviders.map(p => 
                          p.id === provider.id ? { ...p, connected: true, loading: false } : p
                        )
                      );
                      
                      Alert.alert(
                        'Connection Successful',
                        `${provider.name} connected successfully using direct mode.`
                      );
                    } else {
                      throw new Error(directResult.error || 'Direct connection failed');
                    }
                  } catch (directError) {
                    console.error(`Error connecting directly to ${provider.name}:`, directError);
                    
                    Alert.alert(
                      'Connection Failed',
                      directError instanceof Error ? directError.message : `Could not connect to ${provider.name} using direct mode.`
                    );
                    
                    // Reset loading state
                    setProviders(prevProviders => 
                      prevProviders.map(p => 
                        p.id === provider.id ? { ...p, loading: false } : p
                      )
                    );
                  }
                }
              }
            ]
          );
        } else {
          throw new Error(result.error || 'Connection failed');
        }
      }
    } catch (error) {
      console.error(`Error connecting to ${provider.name}:`, error);
      
      Alert.alert(
        'Connection Failed',
        error instanceof Error ? error.message : `Could not connect to ${provider.name}`
      );
      
      // Reset loading state
      setProviders(prevProviders => 
        prevProviders.map(p => 
          p.id === provider.id ? { ...p, loading: false } : p
        )
      );
    }
  };

  const handleDisconnect = async (provider: ProviderInfo) => {
    try {
      // Confirm disconnect
      Alert.alert(
        'Disconnect Provider',
        `Are you sure you want to disconnect ${provider.name}?`,
        [
          {
            text: 'Cancel',
            style: 'cancel'
          },
          {
            text: 'Disconnect',
            style: 'destructive',
            onPress: async () => {
              // Set loading state
              setProviders(prevProviders => 
                prevProviders.map(p => 
                  p.id === provider.id ? { ...p, loading: true } : p
                )
              );
              
              // Disconnect provider
              const schedulingService = new SchedulingService(company!.id);
              const success = await schedulingService.disconnectProvider(provider.providerType);
              
              if (success) {
                // Update provider status
                setProviders(prevProviders => 
                  prevProviders.map(p => 
                    p.id === provider.id ? { ...p, connected: false, loading: false } : p
                  )
                );
                
                Alert.alert(
                  'Success', 
                  `${provider.name} disconnected successfully.`
                );
              } else {
                throw new Error('Disconnection failed');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error(`Error disconnecting ${provider.name}:`, error);
      Alert.alert(
        'Disconnection Failed', 
        `Could not disconnect ${provider.name}. Please try again.`
      );
      
      // Reset loading state
      setProviders(prevProviders => 
        prevProviders.map(p => 
          p.id === provider.id ? { ...p, loading: false } : p
        )
      );
    }
  };

  useEffect(() => {
    // Initialize toast
    return () => {
      // Clean up toast if needed
    };
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={{ marginTop: 20 }}>Loading scheduling providers...</Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <Text variant="headlineMedium">Scheduling Providers</Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Connect your existing scheduling tools to integrate with your SMS AI system.
          </Text>
        </View>

        <View style={styles.providersContainer}>
          {providers.map((provider) => (
            <Card key={provider.id} style={styles.providerCard}>
              <Card.Content style={styles.providerContent}>
                <View style={styles.providerHeader}>
                  <MaterialCommunityIcons
                    name={provider.icon}
                    size={32}
                    color={theme.colors.primary}
                  />
                  <View style={styles.providerInfo}>
                    <Text variant="titleLarge">{provider.name}</Text>
                    <Text variant="bodyMedium">{provider.description}</Text>
                  </View>
                </View>
              </Card.Content>
              <Card.Actions style={styles.cardActions}>
                {provider.loading ? (
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                ) : provider.connected ? (
                  <>
                    <Button 
                      mode="outlined" 
                      onPress={() => handleDisconnect(provider)}
                      style={styles.disconnectButton}
                    >
                      Disconnect
                    </Button>
                    <Button 
                      mode="contained" 
                      onPress={() => router.push(`/settings/scheduling/${provider.id}`)}
                    >
                      Configure
                    </Button>
                  </>
                ) : (
                  <Button 
                    mode="contained" 
                    onPress={() => handleConnect(provider)}
                    disabled={provider.isComingSoon}
                  >
                    {provider.isComingSoon ? 'Coming Soon' : 'Connect'}
                  </Button>
                )}
              </Card.Actions>
            </Card>
          ))}
        </View>

        <Divider style={styles.divider} />

        <View style={styles.section}>
          <Text variant="titleLarge" style={styles.sectionTitle}>
            Internal Scheduling
          </Text>
          <Text variant="bodyMedium" style={styles.sectionDescription}>
            Use our built-in scheduling system to manage appointments directly.
          </Text>
          <Button 
            mode="contained" 
            onPress={() => router.push('/settings/scheduling')}
            style={styles.internalButton}
          >
            Configure Internal Scheduling
          </Button>
        </View>

        <View style={styles.helpSection}>
          <Text variant="titleMedium">Need Help?</Text>
          <Text variant="bodyMedium" style={styles.helpText}>
            Learn how to set up and configure each scheduling provider for optimal integration.
          </Text>
          <Button 
            mode="text" 
            onPress={() => Linking.openURL('https://docs.clientcomm.com/scheduling')}
          >
            View Documentation
          </Button>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  header: {
    marginBottom: 24,
  },
  subtitle: {
    marginTop: 8,
    opacity: 0.7,
  },
  providersContainer: {
    marginBottom: 24,
  },
  providerCard: {
    marginBottom: 16,
    elevation: 2,
  },
  providerContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  providerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  providerInfo: {
    marginLeft: 16,
    flex: 1,
  },
  cardActions: {
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  disconnectButton: {
    marginRight: 8,
  },
  divider: {
    marginVertical: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  sectionDescription: {
    marginBottom: 16,
    opacity: 0.7,
  },
  internalButton: {
    alignSelf: 'flex-start',
  },
  helpSection: {
    backgroundColor: '#f5f5f5',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  helpText: {
    marginVertical: 8,
    opacity: 0.7,
  },
}); 