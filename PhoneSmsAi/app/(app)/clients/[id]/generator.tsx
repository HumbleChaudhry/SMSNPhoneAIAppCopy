import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  TextInput,
  Button,
  Text,
  HelperText,
  Chip,
  SegmentedButtons,
} from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { useClients } from '../../../../contexts/ClientContext';

const FREQUENCIES = [
  { label: 'Daily', value: 'daily' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
];

export default function CreateGeneratorScreen() {
  const { id } = useLocalSearchParams();
  const { clients } = useClients();
  const client = clients.find((c) => c.id === id);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    prompt: '',
    frequency: 'weekly',
  });
  const [error, setError] = useState('');

  if (!client) {
    return (
      <View style={styles.centered}>
        <Text>Client not found</Text>
        <Button onPress={() => router.back()}>Go Back</Button>
      </View>
    );
  }

  const handleCreate = async () => {
    if (!formData.name.trim()) {
      setError('Generator name is required');
      return;
    }
    if (!formData.prompt.trim()) {
      setError('Message prompt is required');
      return;
    }

    setLoading(true);
    try {
      // TODO: Implement generator creation in database
      console.log('Creating generator:', { ...formData, clientId: id });
      router.back();
    } catch (err: any) {
      setError(err.message || 'Failed to create generator');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text variant="headlineMedium" style={styles.title}>
          Create Message Generator
        </Text>

        <View style={styles.clientInfo}>
          <Text variant="bodyLarge">For: {client.name}</Text>
          <Chip icon="phone">{client.phone}</Chip>
        </View>

        <TextInput
          label="Generator Name"
          value={formData.name}
          onChangeText={(text) => setFormData({ ...formData, name: text })}
          mode="outlined"
          style={styles.input}
          placeholder="e.g., Weekly Follow-up"
        />

        <TextInput
          label="Message Prompt"
          value={formData.prompt}
          onChangeText={(text) => setFormData({ ...formData, prompt: text })}
          mode="outlined"
          multiline
          numberOfLines={4}
          style={styles.input}
          placeholder="Describe how the AI should generate messages..."
        />

        <Text variant="bodyMedium" style={styles.label}>
          Frequency
        </Text>
        <SegmentedButtons
          value={formData.frequency}
          onValueChange={(value) =>
            setFormData({ ...formData, frequency: value })
          }
          buttons={FREQUENCIES}
          style={styles.frequency}
        />

        {error ? (
          <HelperText type="error" visible={!!error}>
            {error}
          </HelperText>
        ) : null}

        <View style={styles.actions}>
          <Button
            mode="outlined"
            onPress={() => router.back()}
            style={styles.button}
          >
            Cancel
          </Button>
          <Button
            mode="contained"
            onPress={handleCreate}
            style={styles.button}
            loading={loading}
            disabled={
              loading || !formData.name.trim() || !formData.prompt.trim()
            }
          >
            Create Generator
          </Button>
        </View>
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
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    marginBottom: 20,
    textAlign: 'center',
  },
  clientInfo: {
    marginBottom: 20,
    gap: 8,
  },
  input: {
    marginBottom: 20,
  },
  label: {
    marginBottom: 8,
  },
  frequency: {
    marginBottom: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  button: {
    flex: 1,
  },
});
