import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import { router } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { selectCompany } from '../../../src/utils/companyUtils';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import OnboardingFlow from '../../components/OnboardingFlow';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { supabase } from '../../../lib/supabase';

export default function CompanyRegistration() {
  const { user } = useAuth();
  const { createCompany } = useCompanyStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      router.replace('/(auth)/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleOnboardingComplete = async (formData: Record<string, string>) => {
    if (!user) {
      setError('You must be logged in to register a company');
      return;
    }

    try {
      // Set loading immediately to prevent UI flickering
      setLoading(true);

      // Create the company
      const companyData = {
        name: formData.name,
        phone: formData.phone || undefined,
        address: formData.address || undefined,
        business_hours: formData.businessHours || '9am-5pm Monday to Friday',
        service_area: formData.serviceArea || 'Local',
        twilio_phone_number: formData.twilioPhoneNumber || undefined,
      };

      // Check if the company was already created during onboarding
      if (formData.companyId) {
        // The company was already created by the onboarding flow
        await selectCompany(formData.companyId);
        router.replace('/');
        return; // Never reset loading here, as we're navigating away
      }

      // Otherwise create the company now
      const company = await createCompany(companyData);

      if (company && company.id) {
        await selectCompany(company.id);
        router.replace('/');
        // Don't reset loading here either, as we're navigating away
      } else {
        throw new Error('Failed to create company');
      }
    } catch (err) {
      console.error('Error registering company:', err);
      setError('Failed to register company');
      setLoading(false); // Only reset loading on error
    }
  };

  // Show loading overlay if loading is true
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8f0b0b" />
        <Text style={styles.loadingText}>Setting up your company...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton icon="arrow-left" onPress={() => router.back()} size={24} />
        <Text style={styles.headerTitle}>Create your company</Text>
        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Icon name="logout" size={20} color="#8F0B0B" />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <OnboardingFlow
        onComplete={handleOnboardingComplete}
        showBackButton={true}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  errorContainer: {
    padding: 16,
    backgroundColor: '#ffe6e6',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 8,
  },
  errorText: {
    color: '#d32f2f',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  signOutText: {
    marginLeft: 5,
    color: '#8F0B0B',
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#333',
  },
});
