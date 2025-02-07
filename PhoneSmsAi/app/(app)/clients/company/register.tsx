import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { TextInput, Button, Text, HelperText } from 'react-native-paper';
import { router } from 'expo-router';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../contexts/AuthContext';
import { useCompany } from '../../../../contexts/CompanyContext';

export default function CompanyRegistrationScreen() {
  const { user } = useAuth();
  const { refreshCompany } = useCompany();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    businessHours: '',
    serviceArea: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      setError('Company name is required');
      return;
    }

    if (!user?.id) {
      setError('You must be logged in to register a company');
      return;
    }

    setLoading(true);
    try {
      const { error: dbError } = await supabase.from('companies').insert({
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
        business_hours: formData.businessHours,
        service_area: formData.serviceArea,
        owner_id: user.id,
        subscription_tier: 'free',
        settings: {},
      });

      if (dbError) throw dbError;

      await refreshCompany();

      router.replace('/(app)/clients');
    } catch (err: any) {
      console.error('Error registering company:', err);
      setError(err.message || 'Failed to register company');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text variant="headlineMedium" style={styles.title}>
          Company Registration
        </Text>

        <TextInput
          label="Company Name"
          value={formData.name}
          onChangeText={(text) => setFormData({ ...formData, name: text })}
          style={styles.input}
          mode="outlined"
        />

        <TextInput
          label="Phone Number"
          value={formData.phone}
          onChangeText={(text) => setFormData({ ...formData, phone: text })}
          style={styles.input}
          mode="outlined"
          keyboardType="phone-pad"
        />

        <TextInput
          label="Address"
          value={formData.address}
          onChangeText={(text) => setFormData({ ...formData, address: text })}
          style={styles.input}
          mode="outlined"
          multiline
        />

        <TextInput
          label="Business Hours"
          value={formData.businessHours}
          onChangeText={(text) =>
            setFormData({ ...formData, businessHours: text })
          }
          style={styles.input}
          mode="outlined"
          placeholder="e.g., Mon-Fri 9AM-5PM"
        />

        <TextInput
          label="Service Area"
          value={formData.serviceArea}
          onChangeText={(text) =>
            setFormData({ ...formData, serviceArea: text })
          }
          style={styles.input}
          mode="outlined"
          placeholder="e.g., Greater Toronto Area"
        />

        {error ? (
          <HelperText type="error" visible={!!error}>
            {error}
          </HelperText>
        ) : null}

        <Button
          mode="contained"
          onPress={handleSubmit}
          style={styles.button}
          loading={loading}
          disabled={loading}
        >
          Register Company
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
  content: {
    padding: 20,
  },
  title: {
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    marginBottom: 16,
  },
  button: {
    marginTop: 10,
  },
});
