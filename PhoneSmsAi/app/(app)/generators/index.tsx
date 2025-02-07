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

  return (
    <View style={styles.container}>
      <ScrollView style={styles.list}>
        {generators.map((generator) => (
          <Card key={generator.id} style={styles.card}>
            <Card.Content>
              <View style={styles.cardHeader}>
                <View>
                  <Text variant="titleLarge">{generator.name}</Text>
                  <Text variant="bodyMedium" style={styles.clientName}>
                    {generator.client}
                  </Text>
                </View>
                <Switch
                  value={generator.isActive}
                  onValueChange={(value) =>
                    handleToggleGenerator(generator.id, value)
                  }
                />
              </View>

              <Text variant="bodyMedium" style={styles.prompt}>
                {generator.prompt}
              </Text>

              <View style={styles.details}>
                <Chip icon="clock" style={styles.chip}>
                  {generator.frequency}
                </Chip>
                <View style={styles.runs}>
                  <Text variant="bodySmall">
                    Last run: {generator.lastRun.toLocaleDateString()}
                  </Text>
                  <Text variant="bodySmall">
                    Next run: {generator.nextRun.toLocaleDateString()}
                  </Text>
                </View>
              </View>

              <View style={styles.actions}>
                <Button mode="outlined" onPress={() => {}}>
                  Edit
                </Button>
                <Button
                  mode="contained"
                  onPress={() =>
                    handleToggleGenerator(generator.id, !generator.isActive)
                  }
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
                      <List.Icon icon="check" />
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
                      <List.Icon icon="check" />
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
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={handleCreateGenerator}
                style={styles.modalButton}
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
    backgroundColor: '#f5f5f5',
  },
  list: {
    flex: 1,
    padding: 16,
  },
  card: {
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  clientName: {
    opacity: 0.7,
  },
  prompt: {
    marginVertical: 8,
  },
  details: {
    marginTop: 8,
  },
  chip: {
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  runs: {
    opacity: 0.7,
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
  },
  modal: {
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 8,
    padding: 20,
    maxHeight: '80%',
  },
  modalTitle: {
    marginBottom: 16,
  },
  modalContent: {
    flex: 1,
  },
  input: {
    marginBottom: 16,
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
});
