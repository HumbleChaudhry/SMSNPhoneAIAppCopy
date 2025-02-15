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
} from 'react-native-paper';
import { useClients } from '../../../contexts/ClientContext';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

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

export default function GeneratorsScreen() {
  const { clients } = useClients();
  const [showNewGenerator, setShowNewGenerator] = useState(false);
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    prompt: '',
    frequency: 'daily',
    isActive: true,
  });

  // Example generator for follow-ups
  const generators: Generator[] = [
    {
      id: '1',
      name: 'Car Wash Reminder',
      client: 'John Doe',
      prompt: 'Generate a friendly reminder about car washing services',
      frequency: 'weekly',
      isActive: true,
      lastRun: new Date(),
      nextRun: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  ];

  const handleCreateGenerator = async () => {
    // TODO: Implement generator creation
    setShowNewGenerator(false);
  };

  const handleToggleGenerator = async (generatorId: string, newState: boolean) => {
    // TODO: Implement generator toggle
  };

  return (
    <View style={styles.container}>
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
                  icon="clock"
                  style={styles.chip}
                >
                  {generator.frequency}
                </Chip>
                <View style={styles.runs}>
                  <Text variant="bodySmall">Last run: {generator.lastRun.toLocaleDateString()}</Text>
                  <Text variant="bodySmall">Next run: {generator.nextRun.toLocaleDateString()}</Text>
                </View>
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
          {/* Modal content remains the same */}
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  list: {
    flex: 1,
  },
  card: {
    margin: 16,
    borderRadius: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    color: '#000',
  },
  clientName: {
    color: '#666',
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
    marginTop: 4,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#ff0000',
  },
  modal: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 8,
  },
});
