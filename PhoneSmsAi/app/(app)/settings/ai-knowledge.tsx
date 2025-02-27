import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput, Button, IconButton, Chip, Portal, Dialog } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { supabase } from '../../../lib/supabase';

export default function AIKnowledgeScreen() {
  const router = useRouter();
  const company = useCompanyStore((state) => state.company);
  const [formData, setFormData] = useState({
    about: company?.knowledge?.about || '',
    services: company?.knowledge?.services || [],
    policies: company?.knowledge?.policies || '',
  });
  const [newService, setNewService] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('companies')
        .update({
          knowledge: formData
        })
        .eq('id', company?.id);

      if (error) throw error;
      setShowSuccess(true);
    } catch (err) {
      console.error('Error saving knowledge:', err);
    } finally {
      setLoading(false);
    }
  };

  const addService = () => {
    if (newService.trim()) {
      setFormData(prev => ({
        ...prev,
        services: [...prev.services, newService.trim()]
      }));
      setNewService('');
    }
  };

  const removeService = (index: number) => {
    setFormData(prev => ({
      ...prev,
      services: prev.services.filter((_, i) => i !== index)
    }));
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left" 
          onPress={() => router.back()}
          iconColor="#ff0000"
        />
        <Text variant="headlineMedium">AI Knowledge Base</Text>
      </View>

      <View style={styles.content}>
        <Text variant="titleMedium" style={styles.sectionTitle}>
          About Your Company
        </Text>
        <TextInput
          mode="outlined"
          value={formData.about}
          onChangeText={(text) => setFormData(prev => ({ ...prev, about: text }))}
          multiline
          numberOfLines={4}
          style={styles.input}
          placeholder="Describe your company, services, and unique selling points..."
        />

        <Text variant="titleMedium" style={styles.sectionTitle}>
          Services
        </Text>
        <View style={styles.serviceInput}>
          <TextInput
            mode="outlined"
            value={newService}
            onChangeText={setNewService}
            style={styles.serviceField}
            placeholder="Add a service..."
          />
          <Button 
            mode="contained" 
            onPress={addService}
            style={styles.addButton}
            disabled={!newService.trim()}
          >
            Add
          </Button>
        </View>
        <View style={styles.chipContainer}>
          {formData.services.map((service, index) => (
            <Chip
              key={index}
              onClose={() => removeService(index)}
              style={styles.chip}
            >
              {service}
            </Chip>
          ))}
        </View>

        <Text variant="titleMedium" style={styles.sectionTitle}>
          Company Policies
        </Text>
        <TextInput
          mode="outlined"
          value={formData.policies}
          onChangeText={(text) => setFormData(prev => ({ ...prev, policies: text }))}
          multiline
          numberOfLines={4}
          style={styles.input}
          placeholder="Enter your company policies, terms, and conditions..."
        />

        <Button
          mode="contained"
          onPress={handleSave}
          style={styles.saveButton}
          loading={loading}
          disabled={loading}
        >
          Save Knowledge Base
        </Button>
      </View>

      <Portal>
        <Dialog visible={showSuccess} onDismiss={() => setShowSuccess(false)}>
          <Dialog.Title>Success</Dialog.Title>
          <Dialog.Content>
            <Text>AI Knowledge Base updated successfully!</Text>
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
  sectionTitle: {
    marginTop: 16,
    marginBottom: 8,
    color: '#ff0000',
  },
  input: {
    marginBottom: 16,
  },
  serviceInput: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  serviceField: {
    flex: 1,
    marginRight: 8,
  },
  addButton: {
    backgroundColor: '#ff0000',
    justifyContent: 'center',
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  chip: {
    margin: 4,
  },
  saveButton: {
    marginTop: 24,
    backgroundColor: '#ff0000',
  },
}); 