import React, { useState, useEffect } from 'react';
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
import { generateAIResponse, MessageType, MessageContext } from '../../../src/services/ai';
import { messageService } from '../../../src/services/message.service';

interface Client {
  id: string;
  name: string;
  car?: {
    make?: string;
    model?: string;
    color?: string;
  };
}

interface Generator {
  id: string;
  name: string;
  clientId: string;
  clientName: string;
  prompt: string;
  frequency: string;
  isActive: boolean;
  lastRun: Date | null;
  nextRun: Date;
  lastMessage: string | null;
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
  const [generators, setGenerators] = useState<Generator[]>([
    {
      id: '1',
      name: 'Car Wash Reminder',
      clientId: clients[0]?.id || '',
      clientName: clients[0]?.name || 'Test Client',
      prompt: '',
      frequency: 'weekly',
      isActive: true,
      lastRun: null,
      nextRun: new Date(Date.now() + 10 * 1000),
      lastMessage: null,
    },
  ]);

  useEffect(() => {
    let isRunning = false;
    let lastCheck = Date.now();

    const interval = setInterval(async () => {
      const now = Date.now();
      if (isRunning) return; // Skip if already running
      
      try {
        isRunning = true;
        
        for (const generator of generators) {
          // Only check if it's time and not already processed
          if (generator.isActive && generator.nextRun.getTime() <= now && !generator.lastRun) {
            console.log('Running generator:', generator.id);
            
            const client = clients.find(c => c.id === generator.clientId);
            if (!client) continue;

            const context: MessageContext = {
              clientId: generator.clientId,
              clientName: client.name,
              lastService: generator.lastRun ? new Date(generator.lastRun) : undefined,
              carDetails: {
                make: client.car?.make,
                model: client.car?.model,
                color: client.car?.color,
              },
              timeOfDay: new Date().getHours() < 12 ? 'morning' : 
                        new Date().getHours() < 17 ? 'afternoon' : 'evening',
              daysSinceLastWash: generator.lastRun ? 
                Math.floor((now - new Date(generator.lastRun).getTime()) / (1000 * 60 * 60 * 24)) : 30,
            };

            const response = await generateAIResponse('', MessageType.WASH_REMINDER, context);
            await messageService.sendMessage({
              content: response,
              clientIds: [generator.clientId],
            });

            // Update generator with new run time and message
            setGenerators(prev => prev.map(g => 
              g.id === generator.id ? {
                ...g,
                lastRun: new Date(now),
                nextRun: new Date(now + 7 * 24 * 60 * 60 * 1000),
                lastMessage: response,
              } : g
            ));
          }
        }
      } catch (error) {
        console.error('Failed to run generator:', error);
      } finally {
        isRunning = false;
      }
    }, 5000); // Check every 5 seconds instead of every second

    return () => clearInterval(interval);
  }, [generators, clients]);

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
                    {generator.clientName}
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
                  <Text variant="bodySmall">Last run: {generator.lastRun ? generator.lastRun.toLocaleDateString() : 'Never'}</Text>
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
          <Text>Modal Content</Text>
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
