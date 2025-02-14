import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Text,
  FAB,
  Card,
  Switch,
  Portal,
  Modal,
  TextInput,
  Button,
  List,
  Chip,
  IconButton,
} from 'react-native-paper';
import { useClients } from '../../../contexts/ClientContext';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { generateAIResponse } from '../../../src/services/ai';
import { TouchableOpacity, ActivityIndicator } from 'react-native';

interface Generator {
  id: string;
  name: string;
  client: string;
  prompt: string;
  frequency: string;
  isActive: boolean;
  lastRun: Date;
  nextRun: Date;
}

interface FormData {
  name: string;
  prompt: string;
  frequency: string;
  isActive: boolean;
}

export default function GeneratorsScreen() {
  const { clients } = useClients();
  const [showNewGenerator, setShowNewGenerator] = useState(false);
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>({
    name: '',
    prompt: '',
    frequency: 'daily',
    isActive: true,
  });
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Placeholder for generators list
  const generators: Generator[] = [
    {
      id: '1',
      name: 'Follow-up Generator',
      client: 'John Doe',
      prompt: 'Generate a friendly follow-up message',
      frequency: 'weekly',
      isActive: true,
      lastRun: new Date(),
      nextRun: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  ];

  const handleCreateGenerator = async () => {
    // Implement generator creation logic here
    setShowNewGenerator(false);
    setFormData({
      name: '',
      prompt: '',
      frequency: 'daily',
      isActive: true,
    });
    setSelectedClient(null);
  };

  const handleToggleGenerator = async (
    generatorId: string,
    newState: boolean
  ) => {
    // Implement generator toggle logic here
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    
    setLoading(true);
    setError('');
    
    try {
      const result = await generateAIResponse(prompt);
      setResponse(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate response');
      console.error('Generation error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>AI Text Generator</Text>
      
      <TextInput
        style={styles.input}
        value={prompt}
        onChangeText={setPrompt}
        placeholder="Enter your prompt..."
        multiline
      />

      <TouchableOpacity 
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleGenerate}
        disabled={loading || !prompt.trim()}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Generate</Text>
        )}
      </TouchableOpacity>

      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : response ? (
        <View style={styles.responseContainer}>
          <Text style={styles.responseTitle}>Generated Response:</Text>
          <Text style={styles.response}>{response}</Text>
        </View>
      ) : null}

      <ScrollView style={styles.list}>
        {generators.map((generator) => (
          <Card key={generator.id} style={styles.card}>
            <Card.Content>
              <View style={styles.cardHeader}>
                <View>
                  <Text variant="titleLarge" style={styles.cardTitle}>{generator.name}</Text>
                  <Text variant="bodyMedium" style={styles.clientName}>
                    {generator.client}
                  </Text>
                </View>
                <Switch
                  value={generator.isActive}
                  onValueChange={(value) => handleToggleGenerator(generator.id, value)}
                  color="#ff0000"
                />
              </View>

              <Text variant="bodyMedium" style={styles.prompt}>
                {generator.prompt}
              </Text>

              <View style={styles.details}>
                <Chip 
                  icon={props => <MaterialCommunityIcons name="clock" size={20} color="#ff0000" />}
                  style={[styles.chip, { backgroundColor: '#ff000020' }]}
                  textStyle={{ color: '#ff0000' }}
                >
                  {generator.frequency}
                </Chip>
                <View style={styles.runs}>
                  <Text variant="bodySmall" style={{ color: '#666' }}>
                    Last run: {generator.lastRun.toLocaleDateString()}
                  </Text>
                  <Text variant="bodySmall" style={{ color: '#666' }}>
                    Next run: {generator.nextRun.toLocaleDateString()}
                  </Text>
                </View>
              </View>

              <View style={styles.actions}>
                <Button 
                  mode="outlined" 
                  onPress={() => {}}
                  textColor="#ff0000"
                  style={{ borderColor: '#ff0000' }}
                >
                  Edit
                </Button>
                <Button
                  mode="contained"
                  onPress={() => handleToggleGenerator(generator.id, !generator.isActive)}
                  buttonColor="#ff0000"
                >
                  {generator.isActive ? 'Pause' : 'Start'}
                </Button>
              </View>
            </Card.Content>
          </Card>
        ))}
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => setShowNewGenerator(true)}
      />

      <Portal>
        <Modal
          visible={showNewGenerator}
          onDismiss={() => setShowNewGenerator(false)}
          contentContainerStyle={styles.modal}
        >
          <Text variant="titleLarge" style={styles.modalTitle}>
            Create Generator
          </Text>

          <ScrollView style={styles.modalContent}>
            <TextInput
              label="Generator Name"
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
              mode="outlined"
              style={styles.input}
            />

            <List.Section title="Select Client">
              {clients.map((client) => (
                <List.Item
                  key={client.id}
                  title={client.name}
                  description={client.phone}
                  onPress={() => setSelectedClient(client.id)}
                  right={() =>
                    selectedClient === client.id ? (
                      <List.Icon icon="check" color="#ff0000" />
                    ) : null
                  }
                />
              ))}
            </List.Section>

            <TextInput
              label="Message Prompt"
              value={formData.prompt}
              onChangeText={(text) =>
                setFormData({ ...formData, prompt: text })
              }
              mode="outlined"
              multiline
              numberOfLines={4}
              style={styles.input}
            />

            <List.Section title="Frequency">
              {['daily', 'weekly', 'monthly'].map((freq) => (
                <List.Item
                  key={freq}
                  title={freq.charAt(0).toUpperCase() + freq.slice(1)}
                  onPress={() => setFormData({ ...formData, frequency: freq })}
                  right={() =>
                    formData.frequency === freq ? (
                      <List.Icon icon="check" color="#ff0000" />
                    ) : null
                  }
                />
              ))}
            </List.Section>

            <View style={styles.modalActions}>
              <Button
                mode="outlined"
                onPress={() => setShowNewGenerator(false)}
                style={styles.modalButton}
                textColor="#ff0000"
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={handleCreateGenerator}
                style={styles.modalButton}
                buttonColor="#ff0000"
                disabled={!formData.name || !selectedClient || !formData.prompt}
              >
                Create
              </Button>
            </View>
          </ScrollView>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  error: {
    color: 'red',
    marginTop: 16,
  },
  responseContainer: {
    marginTop: 24,
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  responseTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  response: {
    fontSize: 16,
    lineHeight: 24,
  },
  list: {
    flex: 1,
    padding: 16,
  },
  card: {
    backgroundColor: '#f8f8f8',
    margin: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ff000020',
    elevation: 2,
    shadowColor: '#ff0000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  clientName: {
    color: '#666',
  },
  prompt: {
    marginVertical: 8,
    color: '#000',
  },
  details: {
    marginTop: 8,
  },
  chip: {
    alignSelf: 'flex-start',
    marginBottom: 8,
    backgroundColor: '#ff000020',
  },
  runs: {
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 16,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#ff0000',
  },
  modal: {
    backgroundColor: '#f8f8f8',
    margin: 20,
    borderRadius: 8,
    padding: 20,
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: '#ff000020',
    elevation: 2,
    shadowColor: '#ff0000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  modalTitle: {
    marginBottom: 16,
  },
  modalContent: {
    flex: 1,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 16,
    gap: 8,
  },
  modalButton: {
    minWidth: 100,
  },
  cardTitle: {
    color: '#000',
  },
});
