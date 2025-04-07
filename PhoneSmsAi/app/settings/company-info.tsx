import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput, Button, IconButton, Portal, Dialog, HelperText } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useCompanyStore } from '../../src/stores/CompanyStore';
import { supabase } from '../../lib/supabase';
import { appColors } from '../../src/theme';
// Replace the countries import with a simple array
// import { countries } from '../../src/utils/countries';

// Define common countries directly in this file
const countries = [
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'AU', name: 'Australia' },
  // Add more as needed
];

export default function CompanyInfoScreen() {
  const router = useRouter();
  const { company, updateCompany } = useCompanyStore();
  const [formData, setFormData] = useState({
    name: company?.name || '',
    phone: company?.phone || '',
    email: company?.email || '',
    address: company?.address || '',
    city: company?.city || '',
    country: company?.country || 'US',
  });
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!company) return;
    
    if (!formData.city?.trim()) {
      setError('City is required for proper timezone handling');
      return;
    }
    
    setLoading(true);
    try {
      await updateCompany(company.id, formData);
      setShowSuccess(true);
    } catch (error) {
      console.error('Error updating company:', error);
      setError('Failed to update company');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left" 
          onPress={() => router.back()}
          iconColor="#8F0B0B"
        />
        <Text variant="headlineMedium">Company Information</Text>
      </View>

      <View style={styles.content}>
        <TextInput
          label="Company Name"
          value={formData.name}
          onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
          style={styles.input}
          mode="outlined"
        />

        <TextInput
          label="Phone Number"
          value={formData.phone}
          onChangeText={(text) => setFormData(prev => ({ ...prev, phone: text }))}
          style={styles.input}
          mode="outlined"
          keyboardType="phone-pad"
        />

        <TextInput
          label="Email"
          value={formData.email}
          onChangeText={(text) => setFormData(prev => ({ ...prev, email: text }))}
          style={styles.input}
          mode="outlined"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          label="Street Address"
          value={formData.address}
          onChangeText={(text) => setFormData(prev => ({ ...prev, address: text }))}
          style={styles.input}
          mode="outlined"
          multiline
          numberOfLines={2}
        />

        <TextInput
          label="City"
          value={formData.city}
          onChangeText={(text) => setFormData(prev => ({ ...prev, city: text }))}
          style={styles.input}
          mode="outlined"
          error={!!error && !formData.city?.trim()}
        />
        {!!error && !formData.city?.trim() && (
          <HelperText type="error" visible={true}>
            {error}
          </HelperText>
        )}

        <TextInput
          label="Country"
          value={formData.country}
          onChangeText={(text) => setFormData(prev => ({ ...prev, country: text }))}
          style={styles.input}
          mode="outlined"
        />

        <Button
          mode="contained"
          onPress={handleSave}
          style={styles.saveButton}
          loading={loading}
          disabled={loading}
        >
          Save Changes
        </Button>
      </View>

      <Portal>
        <Dialog visible={showSuccess} onDismiss={() => setShowSuccess(false)}>
          <Dialog.Title>Success</Dialog.Title>
          <Dialog.Content>
            <Text>Company information updated successfully!</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowSuccess(false)}>OK</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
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
    padding: 16,
    backgroundColor: '#fff',
    elevation: 2,
  },
  content: {
    padding: 16,
  },
  input: {
    marginBottom: 16,
  },
  saveButton: {
    marginTop: 24,
    backgroundColor: appColors.primary,
  },
}); 