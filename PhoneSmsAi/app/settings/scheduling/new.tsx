import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { Text, Card, Button, TextInput, Divider, ActivityIndicator, Switch } from 'react-native-paper';
import { router } from 'expo-router';
import { supabase } from '../../../lib/supabase';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { SchedulingProviderType } from '../../../src/services/SchedulingAdapterService';

export default function NewProviderScreen() {
  const { company } = useCompanyStore();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('Internal Scheduling System');
  const [isActive, setIsActive] = useState(true);
  
  const handleCreateInternal = async () => {
    setSaving(true);
    try {
      // Basic validation
      if (!name.trim()) {
        Alert.alert('Validation Error', 'Provider name is required');
        setSaving(false);
        return;
      }
      
      // Check if internal provider already exists
      const { data: existingProviders, error: checkError } = await supabase
        .from('scheduling_providers')
        .select('id')
        .eq('company_id', company?.id)
        .eq('provider_type', SchedulingProviderType.INTERNAL);
        
      if (checkError) {
        console.error('Error checking existing providers:', checkError);
      } else if (existingProviders && existingProviders.length > 0) {
        Alert.alert('Provider Exists', 'An internal provider already exists. You can only have one internal provider.');
        setSaving(false);
        return;
      }
      
      // Check if we need to make this the default provider
      const { data: existingAnyProviders, error: countError } = await supabase
        .from('scheduling_providers')
        .select('id')
        .eq('company_id', company?.id);
        
      const isDefault = !existingAnyProviders || existingAnyProviders.length === 0;
      
      const { data, error } = await supabase
        .from('scheduling_providers')
        .insert({
          company_id: company?.id,
          name,
          provider_type: SchedulingProviderType.INTERNAL,
          is_active: isActive,
          is_default: isDefault,
          config: {},
          field_mapping: {},
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
        
      if (error) {
        console.error('Error creating provider:', error);
        Alert.alert('Error', 'Failed to create provider');
      } else {
        Alert.alert('Success', 'Internal provider created successfully');
        router.push('/settings/scheduling');
      }
    } catch (error) {
      console.error('Error in handleCreateInternal:', error);
      Alert.alert('Error', 'An error occurred while creating provider');
    } finally {
      setSaving(false);
    }
  };
  
  return (
    <ScrollView style={styles.container}>
      <Card style={styles.headerCard}>
        <Card.Content>
          <Text variant="headlineMedium">New Scheduling Provider</Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Set up scheduling options for your company
          </Text>
        </Card.Content>
      </Card>
      
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleLarge" style={styles.cardTitle}>Internal System</Text>
          <Text variant="bodyMedium" style={styles.cardDescription}>
            Use our built-in scheduling system with no external connections required
          </Text>
          
          <Divider style={styles.divider} />
          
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
          
          <Button
            mode="contained"
            onPress={handleCreateInternal}
            style={styles.button}
            loading={saving}
            disabled={saving}
          >
            Create Internal Provider
          </Button>
        </Card.Content>
      </Card>
      
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleLarge" style={styles.cardTitle}>External Providers</Text>
          <Text variant="bodyMedium" style={styles.cardDescription}>
            Connect to your existing scheduling services like Google Calendar, Outlook, Calendly and more
          </Text>
          
          <Button
            mode="contained"
            onPress={() => router.push('/settings/scheduling/marketplace')}
            style={styles.marketplaceButton}
            icon="shopping"
          >
            Browse Marketplace
          </Button>
        </Card.Content>
      </Card>
      
      <View style={styles.buttonContainer}>
        <Button
          mode="outlined"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          Cancel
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
  card: {
    margin: 16,
    marginTop: 8,
  },
  cardTitle: {
    marginBottom: 8,
  },
  cardDescription: {
    marginBottom: 16,
    opacity: 0.7,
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
  button: {
    marginTop: 8,
  },
  marketplaceButton: {
    marginTop: 16,
  },
  buttonContainer: {
    margin: 16,
  },
  backButton: {
    marginBottom: 24,
  }
}); 