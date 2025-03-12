import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { TextInput, Button, Text, HelperText, Chip } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { useClients } from '../../../contexts/ClientContext';

interface FormData {
  name: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  tags: string[];
  last_contact: string;
  next_contact: string;
  status: 'active' | 'inactive';
  metadata: Record<string, any>;
}

export default function NewClientScreen() {
  const { addClient, error: contextError } = useClients();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    phone: '',
    address: '',
    notes: '',
    tags: [],
    last_contact: '',
    next_contact: '',
    status: 'active',
    metadata: {},
  });
  const [newTag, setNewTag] = useState('');
  const [error, setError] = useState('');
  const params = useLocalSearchParams<{ phone?: string, returnTo?: string }>();
  
  // Pre-fill phone if provided
  useEffect(() => {
    if (params.phone) {
      setFormData((prev) => ({
        ...prev,
        phone: params.phone || '',
      }));
    }
  }, [params.phone]);

  const handleAddTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()],
      }));
      setNewTag('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tag),
    }));
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      setError('Client name is required');
      return;
    }
    if (!formData.phone.trim()) {
      setError('Phone number is required');
      return;
    }

    setLoading(true);
    try {
      await addClient(formData);
      // Navigate back to chat if returnTo is provided
      if (params.returnTo) {
        router.replace(params.returnTo);
      } else {
        router.replace('/clients');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text variant="headlineMedium" style={styles.title}>
          Add New Client
        </Text>

        <TextInput
          label="Name"
          value={formData.name}
          onChangeText={(text) => setFormData({ ...formData, name: text })}
          style={styles.input}
          mode="outlined"
        />

        <TextInput
          label="Email"
          value={formData.email}
          onChangeText={(text) => setFormData({ ...formData, email: text })}
          style={styles.input}
          mode="outlined"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          label="Phone"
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
          label="Notes"
          value={formData.notes}
          onChangeText={(text) => setFormData({ ...formData, notes: text })}
          style={styles.input}
          mode="outlined"
          multiline
          numberOfLines={3}
        />

        <View style={styles.tagsContainer}>
          <Text variant="bodyMedium" style={styles.tagsLabel}>
            Tags
          </Text>
          <View style={styles.tagInput}>
            <TextInput
              value={newTag}
              onChangeText={setNewTag}
              placeholder="Add a tag"
              mode="outlined"
              style={styles.tagInputField}
              onSubmitEditing={handleAddTag}
            />
            <Button
              mode="contained"
              onPress={handleAddTag}
              disabled={!newTag.trim()}
            >
              Add
            </Button>
          </View>
          <View style={styles.tags}>
            {formData.tags.map((tag) => (
              <Chip
                key={tag}
                onClose={() => handleRemoveTag(tag)}
                style={styles.tag}
              >
                {tag}
              </Chip>
            ))}
          </View>
        </View>

        {(error || contextError) && (
          <HelperText type="error" visible={!!(error || contextError)}>
            {error || contextError}
          </HelperText>
        )}

        <View style={styles.buttons}>
          <Button
            mode="outlined"
            onPress={() => router.back()}
            style={[styles.button, styles.cancelButton]}
          >
            Cancel
          </Button>
          <Button
            mode="contained"
            onPress={handleSubmit}
            style={{ backgroundColor: '#8F0B0B' }}
            loading={loading}
            disabled={loading}
          >
            Add Client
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
  title: {
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    marginBottom: 16,
  },
  tagsContainer: {
    marginBottom: 16,
  },
  tagsLabel: {
    marginBottom: 8,
  },
  tagInput: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tagInputField: {
    flex: 1,
    marginRight: 8,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    marginRight: 8,
    marginBottom: 8,
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  button: {
    flex: 1,
    marginHorizontal: 4,
  },
  cancelButton: {
    borderColor: '#666',
  },
});
