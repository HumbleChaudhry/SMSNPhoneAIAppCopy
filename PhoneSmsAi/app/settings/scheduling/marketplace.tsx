import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Image, TouchableOpacity, Alert, Linking } from 'react-native';
import { Text, Card, Button, Divider, ActivityIndicator, Chip } from 'react-native-paper';
import { router } from 'expo-router';
import { supabase } from '../../../lib/supabase';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { SchedulingProviderType } from '../../../src/services/SchedulingAdapterService';

interface MarketplaceProvider {
  id: string;
  name: string;
  logo: string;
  description: string;
  type: SchedulingProviderType;
  popular: boolean;
  setupUrl?: string;
  comingSoon?: boolean;
}

export default function SchedulingMarketplaceScreen() {
  const { company } = useCompanyStore();
  const [connecting, setConnecting] = useState<string | null>(null);
  
  // List of available providers in the marketplace
  const availableProviders: MarketplaceProvider[] = [
    {
      id: 'google',
      name: 'Google Calendar',
      logo: 'https://upload.wikimedia.org/wikipedia/commons/a/a5/Google_Calendar_icon_%282020%29.svg',
      description: 'Connect your Google Calendar to schedule appointments and manage your availability.',
      type: SchedulingProviderType.GOOGLE_CALENDAR,
      popular: true,
      setupUrl: 'https://accounts.google.com/o/oauth2/auth?client_id=YOUR_CLIENT_ID&redirect_uri=YOUR_REDIRECT_URI&scope=https://www.googleapis.com/auth/calendar&response_type=code',
    },
    {
      id: 'microsoft',
      name: 'Microsoft Outlook',
      logo: 'https://upload.wikimedia.org/wikipedia/commons/d/df/Microsoft_Office_Outlook_%282018%E2%80%93present%29.svg',
      description: 'Sync with your Outlook calendar to manage appointments seamlessly.',
      type: SchedulingProviderType.MICROSOFT_OUTLOOK,
      popular: true,
      setupUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=YOUR_CLIENT_ID&redirect_uri=YOUR_REDIRECT_URI&response_type=code&scope=Calendars.ReadWrite',
    },
    {
      id: 'calendly',
      name: 'Calendly',
      logo: 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/calendly.svg',
      description: 'Use your existing Calendly account to handle scheduling and availability.',
      type: SchedulingProviderType.CALENDLY,
      popular: true,
      setupUrl: 'https://auth.calendly.com/oauth/authorize?client_id=YOUR_CLIENT_ID&redirect_uri=YOUR_REDIRECT_URI&response_type=code&scope=default',
    },
    {
      id: 'acuity',
      name: 'Acuity Scheduling',
      logo: 'https://play-lh.googleusercontent.com/CmRR4EJEtx0Y50rRKBGQ9Cy_qrrrHU7HmaqLQnVjv3HVQDPiyEfK2Kg65bQCgQIKMA',
      description: 'Integrate with Acuity Scheduling for powerful appointment management.',
      type: SchedulingProviderType.ACUITY,
      popular: false,
      comingSoon: true
    },
    {
      id: 'squareup',
      name: 'Square Appointments',
      logo: 'https://play-lh.googleusercontent.com/NeYpBYh-K-vINM_xZ6XzLYzWG3qYrGV-W6S6R7bjymvRRU-Zn7biA7U5mTGcDBGxkQ',
      description: 'Manage appointments and accept payments with Square.',
      type: SchedulingProviderType.INTERNAL,
      popular: false,
      setupUrl: 'https://connect.squareup.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&scope=APPOINTMENTS_WRITE+APPOINTMENTS_READ&response_type=code',
    },
    {
      id: 'setmore',
      name: 'Setmore',
      logo: 'https://play-lh.googleusercontent.com/v9FlyhYJN4h_jMUWQwR8_RZ7vZ2_DKZWm6YnBHvwifI3wmXYTZm9AUQjowBnYDnKxe7J',
      description: 'Automate appointments with Setmore online scheduling.',
      type: SchedulingProviderType.INTERNAL,
      popular: false,
      setupUrl: 'https://my.setmore.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&redirect_uri=YOUR_REDIRECT_URI&response_type=code',
    },
    {
      id: 'squire',
      name: 'Squire',
      logo: 'https://play-lh.googleusercontent.com/aTOlWXBcVMwLKxJUODRgSJgubBY8T3kFPXLPnYBEJIU9Vn5qY0BqFYI5Qk2YeJgpwbs=w480-h960-rw',
      description: 'Book appointments with the leading business management platform.',
      type: SchedulingProviderType.INTERNAL,
      popular: false,
      comingSoon: true,
    }
  ];
  
  const handleConnect = async (provider: MarketplaceProvider) => {
    if (provider.comingSoon) {
      Alert.alert(
        'Coming Soon',
        `Integration with ${provider.name} is coming soon! Stay tuned for updates.`,
        [{ text: 'OK' }]
      );
      return;
    }
    
    setConnecting(provider.id);
    
    try {
      // For OAuth providers, this would redirect to their auth flow
      if (provider.setupUrl) {
        // In a real app, we should save the provider info in state or DB before redirecting
        // so we can complete the OAuth flow when the user returns
        await supabase
          .from('scheduling_oauth_requests')
          .insert({
            company_id: company?.id,
            provider_type: provider.type,
            created_at: new Date().toISOString(),
          });
        
        // Open the OAuth URL in a browser
        Linking.openURL(provider.setupUrl);
        setConnecting(null);
        return;
      }
      
      // We shouldn't reach here with the updated UI, but just in case
      Alert.alert('Error', 'No setup URL provided for this provider');
      setConnecting(null);
    } catch (error) {
      console.error('Error in handleConnect:', error);
      Alert.alert('Error', 'An error occurred while connecting to the provider');
      setConnecting(null);
    }
  };
  
  return (
    <ScrollView style={styles.container}>
      <Card style={styles.headerCard}>
        <Card.Content>
          <Text variant="headlineMedium">Scheduling Marketplace</Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Connect your favorite scheduling tools with just a few clicks
          </Text>
        </Card.Content>
      </Card>
      
      <View style={styles.filtersContainer}>
        <Chip 
          selected 
          mode="outlined" 
          style={styles.filterChip}
          icon="check"
        >
          All
        </Chip>
        <Chip mode="outlined" style={styles.filterChip} icon="fire">
          Popular
        </Chip>
        <Chip mode="outlined" style={styles.filterChip} icon="calendar">
          Calendars
        </Chip>
      </View>
      
      <View style={styles.providersContainer}>
        <Text variant="titleMedium" style={styles.sectionTitle}>
          Available Providers
        </Text>
        
        {availableProviders.map(provider => (
          <Card key={provider.id} style={[styles.providerCard, provider.comingSoon && styles.comingSoonCard]}>
            <View style={styles.providerHeader}>
              <Image 
                source={{ uri: provider.logo }} 
                style={styles.providerLogo} 
                resizeMode="contain"
              />
              <View style={styles.providerInfo}>
                <Text variant="titleMedium">{provider.name}</Text>
                {provider.popular && <Chip compact style={styles.popularChip}>Popular</Chip>}
                {provider.comingSoon && <Chip compact style={styles.comingSoonChip}>Coming Soon</Chip>}
              </View>
            </View>
            <Card.Content>
              <Text variant="bodyMedium">{provider.description}</Text>
            </Card.Content>
            <Card.Actions style={styles.cardActions}>
              <Button
                mode={provider.comingSoon ? "outlined" : "contained"}
                onPress={() => handleConnect(provider)}
                loading={connecting === provider.id}
                disabled={connecting !== null || provider.comingSoon}
                icon={provider.comingSoon ? "clock-outline" : "login"}
                style={styles.connectButton}
              >
                {provider.comingSoon ? "Notify Me" : "Connect Account"}
              </Button>
            </Card.Actions>
          </Card>
        ))}
      </View>
      
      <View style={styles.bottomActions}>
        <Button
          mode="outlined"
          onPress={() => router.push('/settings/scheduling')}
          style={styles.backButton}
        >
          Back to Providers
        </Button>
      </View>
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
  subtitle: {
    marginTop: 8,
    opacity: 0.7,
  },
  filtersContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexWrap: 'wrap',
  },
  filterChip: {
    marginRight: 8,
    marginBottom: 8,
  },
  providersContainer: {
    padding: 16,
  },
  sectionTitle: {
    marginBottom: 16,
    fontWeight: 'bold',
  },
  providerCard: {
    marginBottom: 16,
    borderRadius: 8,
    overflow: 'hidden',
  },
  comingSoonCard: {
    opacity: 0.8,
  },
  providerHeader: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  providerLogo: {
    width: 48,
    height: 48,
    marginRight: 16,
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
  },
  providerInfo: {
    flex: 1,
  },
  popularChip: {
    marginTop: 4,
    backgroundColor: '#e3f2fd',
    alignSelf: 'flex-start',
  },
  comingSoonChip: {
    marginTop: 4,
    backgroundColor: '#fff3e0',
    alignSelf: 'flex-start',
  },
  cardActions: {
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  connectButton: {
    minWidth: 120,
  },
  bottomActions: {
    padding: 16,
    paddingTop: 0,
    marginBottom: 24,
  },
  backButton: {
    marginTop: 8,
  },
}); 