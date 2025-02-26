import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import {
  TextInput,
  Button,
  Text,
  HelperText,
  Portal,
  Dialog,
} from 'react-native-paper';
import { useCompany } from '../../../../contexts/CompanyContext';
import { Company, UpdateCompanyData } from '../../../../src/types';

// Add a new section for AI knowledge
interface CompanyKnowledge {
  about: string;
  services: string[];
  faqs: Array<{question: string, answer: string}>;
  policies: string;
}

export default function CompanySettingsScreen() {
  const { company, updateCompany, error } = useCompany();
  const [loading, setLoading] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [formData, setFormData] = useState({
    name: company?.name || '',
    phone: company?.phone || '',
    address: company?.address || '',
    business_hours: company?.business_hours || '',
    service_area: company?.service_area || '',
    knowledge: company?.knowledge || {
      about: '',
      services: [],
      faqs: [],
      policies: ''
    }
  });
  const [formError, setFormError] = useState('');

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      setFormError('Company name is required');
      return;
    }

    setLoading(true);
    try {
      await updateCompany({
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
        business_hours: formData.business_hours,
        service_area: formData.service_area,
        knowledge: formData.knowledge
      });
      setShowSaveDialog(true);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setFormError(err.message);
      } else {
        setFormError('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text variant="headlineMedium" style={styles.title}>
          Company Settings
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
          placeholder="e.g., Greater Toronto Area"
        />

        <Text variant="titleLarge" style={styles.sectionTitle}>AI Knowledge Base</Text>
        
        <TextInput
          label="About Your Company"
          value={formData.knowledge.about}
          onChangeText={(text) => setFormData(prev => ({
            ...prev,
            knowledge: { ...prev.knowledge, about: text }
          }))}
          style={styles.input}
          mode="outlined"
          multiline
          numberOfLines={4}
        />

        <TextInput
          label="Company Policies"
          value={formData.knowledge.policies}
          onChangeText={(text) => setFormData(prev => ({
            ...prev,
            knowledge: { ...prev.knowledge, policies: text }
          }))}
          style={styles.input}
          mode="outlined"
          multiline
          numberOfLines={4}
        />

        {(formError || error) && (
          <HelperText type="error" visible={!!(formError || error)}>
            {formError || error}
          </HelperText>
        )}

        <Button
          mode="contained"
          onPress={handleSubmit}
          style={styles.button}
          loading={loading}
          disabled={loading}
        >
          Save Settings
        </Button>
      </View>

      <Portal>
        <Dialog
          visible={showSaveDialog}
          onDismiss={() => setShowSaveDialog(false)}
        >
          <Dialog.Title>Success</Dialog.Title>
          <Dialog.Content>
            <Text>Company settings have been updated successfully.</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowSaveDialog(false)}>OK</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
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
  sectionTitle: {
    marginBottom: 10,
  },
});
