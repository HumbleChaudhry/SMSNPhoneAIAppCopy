import React, { useState } from 'react';
import { View, StyleSheet, StatusBar } from 'react-native';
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

  const handleOnboardingComplete = async (formData: Record<string, string>) => {
    if (!user) {
      setError('You must be logged in to complete onboarding');
      return;
    }

    try {
      // If twilio phone number and company ID are already set during the flow,
      // we can skip the company creation step
      if (formData.companyId) {
        await selectCompany(formData.companyId);
        router.replace('/');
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

      // Create the company
      const company = await createCompany(companyData);

      if (company && company.id) {
        await selectCompany(company.id);
        // Navigate to the main app
        router.replace('/');
      }
    } catch (err) {
      console.error('Error during onboarding:', err);
      setError(
        err instanceof Error ? err.message : 'An unexpected error occurred'
      );
    }
  };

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
});
