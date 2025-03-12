import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { TextInput, Button, Text, Surface, useTheme } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useCompanyStore, type Company } from '../../../src/stores/CompanyStore';

export default function CompanyRegister() {
  const router = useRouter();
  const theme = useTheme();
  const { createCompany } = useCompanyStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<Company>>({
    name: '',
    phone: '',
    address: '',
    business_hours: '',
    service_area: '',
    status: 'active' as const,
    metrics: {
      clientCount: 0,
      messageCount: 0,
      generatorCount: 0,
    },
  });

  const handleSubmit = async () => {
    if (!formData.name?.trim()) {
      setError('Company name is required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await createCompany(formData);
      router.replace('/(auth)/company-select');
    } catch (error) {
      console.error('Failed to create company:', error);
      setError(
        error instanceof Error ? error.message : 'Failed to create company'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Surface style={styles.card}>
        <Text variant="headlineMedium" style={styles.title}>
          Register New Company
        </Text>

        <TextInput
          label="Company Name"
          value={formData.name}
          onChangeText={(text) => setFormData({ ...formData, name: text })}
          style={styles.input}
          mode="outlined"
        />

        <TextInput
          label="Phone"
          value={formData.phone}
          onChangeText={(text) => setFormData({ ...formData, phone: text })}
          style={styles.input}
          keyboardType="phone-pad"
          mode="outlined"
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
          value={formData.business_hours}
          onChangeText={(text) =>
            setFormData({ ...formData, business_hours: text })
          }
          style={styles.input}
          mode="outlined"
          placeholder="e.g., Mon-Fri 9AM-5PM"
        />

        <TextInput
          label="Service Area"
          value={formData.service_area}
          onChangeText={(text) =>
            setFormData({ ...formData, service_area: text })
          }
          style={styles.input}
          mode="outlined"
        />

        {error && (
          <Text style={[styles.error, { color: theme.colors.error }]}>
            {error}
          </Text>
        )}

        <Button
          mode="contained"
          onPress={handleSubmit}
          loading={loading}
          disabled={loading || !formData.name}
          style={styles.button}
          labelStyle={styles.buttonText}
          buttonColor="#8F0B0B"
        >
          Create Company
        </Button>
      </Surface>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  card: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f8f8f8',
    borderWidth: 1,
    borderColor: '#8F0B0B20',
    elevation: 2,
    shadowColor: '#8F0B0B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  title: {
    marginBottom: 24,
    textAlign: 'center',
    color: '#000',
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'System',
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
    borderColor: '#8F0B0B20',
  },
  button: {
    marginTop: 24,
    paddingVertical: 6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'System',
  },
  error: {
    marginBottom: 16,
    textAlign: 'center',
    color: '#8F0B0B',
  },
});
