import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { TextInput, Button, Text } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useCompanyStore } from '../../src/stores/CompanyStore';

export default function CompanyRegister() {
  const router = useRouter();
  const { createCompany } = useCompanyStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    business_hours: '',
    service_area: '',
  });

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);

    try {
      await createCompany(formData);
      // Navigate back to company select screen
      router.replace('/(auth)/company-select');
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Failed to create company'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        label="Company Name"
        value={formData.name}
        onChangeText={(text) => setFormData({ ...formData, name: text })}
        style={styles.input}
      />
      <TextInput
        label="Phone"
        value={formData.phone}
        onChangeText={(text) => setFormData({ ...formData, phone: text })}
        style={styles.input}
        keyboardType="phone-pad"
      />
      <TextInput
        label="Address"
        value={formData.address}
        onChangeText={(text) => setFormData({ ...formData, address: text })}
        style={styles.input}
      />
      <TextInput
        label="Business Hours"
        value={formData.business_hours}
        onChangeText={(text) =>
          setFormData({ ...formData, business_hours: text })
        }
        style={styles.input}
        placeholder="e.g., Mon-Fri 9AM-5PM"
      />
      <TextInput
        label="Service Area"
        value={formData.service_area}
        onChangeText={(text) =>
          setFormData({ ...formData, service_area: text })
        }
        style={styles.input}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <Button
        mode="contained"
        onPress={handleSubmit}
        loading={loading}
        disabled={loading || !formData.name}
        style={styles.button}
      >
        Create Company
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#fff',
  },
  input: {
    marginBottom: 16,
  },
  button: {
    marginTop: 16,
  },
  error: {
    color: 'red',
    marginBottom: 16,
  },
});
