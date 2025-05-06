import React, { useState } from 'react';
import { View, StyleSheet, StatusBar, ActivityIndicator } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyStore } from '../../src/stores/CompanyStore';
import OnboardingFlow from '../components/OnboardingFlow';
import { selectCompany } from '../../src/utils/companyUtils';

export default function OnboardingScreen() {
  const { user } = useAuth();
  const { createCompany } = useCompanyStore();
  const [error, setError] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const handleOnboardingComplete = async (formData: Record<string, string>) => {
    console.log('Onboarding complete, processing data:', formData);
    
    if (!user) {
      console.error('No authenticated user found');
      setError('You must be logged in to complete onboarding');
      return;
    }

    try {
      // Set transitioning state to true immediately to prevent UI flickering
      setIsTransitioning(true);
      
      // If twilio phone number and company ID are already set during the flow,
      // we can skip the company creation step
      if (formData.companyId) {
        console.log('Company ID already exists, selecting company:', formData.companyId);
        const success = await selectCompany(formData.companyId);
        if (success) {
          console.log('Company selection successful, navigating to home');
          router.replace('/');
        } else {
          console.error('Company selection failed');
          setError('Failed to select company. Please try again.');
          setIsTransitioning(false);
        }
        return;
      }

      // Create company data object
      const companyData = {
        name: formData.name,
        phone: formData.phone || undefined,
        address: formData.address || undefined,
        business_hours: formData.businessHours || '9am-5pm Monday to Friday',
        service_area: formData.serviceArea || 'Local',
        twilio_phone_number: formData.twilioPhoneNumber || undefined,
      };

      console.log('Creating company with data:', companyData);
      // Create the company
      const company = await createCompany(companyData);

      if (company && company.id) {
        console.log('Company created successfully:', company.id);
        console.log('Selecting company...');
        const success = await selectCompany(company.id);
        if (success) {
          console.log('Company selection successful, navigating to home');
          // Navigate to the main app
          router.replace('/');
        } else {
          console.error('Company selection failed');
          setError('Failed to select company. Please try again.');
          setIsTransitioning(false);
        }
      } else {
        console.error('Company creation returned no company ID');
        setError('Failed to create company. Please try again.');
        setIsTransitioning(false);
      }
    } catch (err) {
      console.error('Error during onboarding:', err);
      setError(
        err instanceof Error ? err.message : 'An unexpected error occurred'
      );
      setIsTransitioning(false);
    }
  };

  // If transitioning, show a loading screen instead of the onboarding flow
  if (isTransitioning) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8f0b0b" />
        <Text style={styles.loadingText}>Setting up your company...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <OnboardingFlow
        onComplete={handleOnboardingComplete}
        showBackButton={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  errorContainer: {
    padding: 16,
    backgroundColor: '#ffe6e6',
    margin: 16,
    borderRadius: 8,
  },
  errorText: {
    color: '#d32f2f',
    textAlign: 'center',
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
