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
import { supabase } from '../../../lib/supabase';

type Client = {
  id: string;
  name: string;
  car: {
    make?: string;
    model?: string;
    color?: string;
  };
  company_id: string;
}

interface Generator {
  id: string;
  name: string;
  clientId: string;
  clientName: string;
  type: string;
  settings: {
    template: string;
  };
  company_id: string;
  last_run?: Date | null;
  last_message?: string | null;
  clients?: { id: string; name: string }[];
  isActive: boolean;
}

export default function GeneratorsScreen() {
  const { clients: rawClients } = useClients();
  const clients = rawClients as unknown as Client[];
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
      id: '42e0a6c7-2b2b-4390-b18a-6bd02652a8dc',
      name: 'Car Wash Reminder',
      clientId: clients[0]?.id || '',
      clientName: clients[0]?.name || 'Test Client',
      type: 'wash_reminder',
      settings: {
        template: 'default',
      },
      company_id: clients[0]?.company_id || '',
      isActive: true,
    },
  ]);

  const handleCreateGenerator = async () => {
    // TODO: Implement generator creation
    setShowNewGenerator(false);
  };

  const handleSendNow = async (generator: Generator) => {
    try {
      const client = clients.find(c => c.id === generator.clientId);
      if (!client) return;

      // Get last wash reminder message
      const { data: lastMessage } = await supabase
        .from('messages')
        .select('body')
        .eq('client_id', generator.clientId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      const context: MessageContext = {
        clientId: generator.clientId,
        clientName: client.name,
        last_run: generator.last_run ? new Date(generator.last_run) : undefined,
        carDetails: {
          make: client.car?.make,
          model: client.car?.model,
          color: client.car?.color,
        },
        timeOfDay: new Date().getHours() < 12 ? 'morning' : 
                  new Date().getHours() < 17 ? 'afternoon' : 'evening',
        lastMessage: lastMessage?.body
      };

      const response = await generateAIResponse('', MessageType.WASH_REMINDER, context);
      await messageService.sendMessage({
        content: response,
        clientIds: [generator.clientId],
      });

      // Update generator in Supabase
      const { error } = await supabase
        .from('generators')
        .update({
          last_run: new Date().toISOString(),
          last_message: response,
        })
        .eq('id', generator.id);

      if (error) throw error;

      // Update local state
      setGenerators(prev => prev.map(g => 
        g.id === generator.id ? {
          ...g,
          last_run: new Date(),
          last_message: response,
        } : g
      ));
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleToggle = (generator: Generator) => {
    // TODO: Implement toggle logic
  };

  const removeClientFromGenerator = async (generatorId: string, clientId: string) => {
    const { error } = await supabase
      .from('generator_clients')
      .delete()
      .match({ generator_id: generatorId, client_id: clientId });
    
    if (error) {
      console.error('Error removing client:', error);
      return;
    }
    
    // Update local state
    setGenerators(prev => 
      prev.map(g => g.id === generatorId ? {
        ...g,
        clients: g.clients?.filter(c => c.id !== clientId)
      } : g)
    );
  };

  const showAddClientModal = (generatorId: string) => {
    // TODO: Implement add client modal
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
                <Switch value={generator.isActive} onValueChange={() => handleToggle(generator)} />
              </View>

              <Text variant="bodyMedium" style={styles.prompt}>
                {generator.type}
              </Text>

              <View style={styles.details}>
                <View style={styles.runs}>
                  <Text variant="bodySmall">Last run: {generator.last_run ? generator.last_run.toLocaleDateString() : 'Never'}</Text>
                </View>
              </View>
              <View style={styles.actions}>
                <Button 
                  mode="contained"
                  onPress={() => handleSendNow(generator)}
                  style={styles.sendButton}
                >
                  Send Now
                </Button>
              </View>

              <View style={styles.clientList}>
                <Text>Clients:</Text>
                {generator.clients?.map(client => (
                  <Chip key={client.id} onClose={() => removeClientFromGenerator(generator.id, client.id)}>
                    {client.name}
                  </Chip>
                ))}
                <Button 
                  mode="outlined" 
                  onPress={() => showAddClientModal(generator.id)}
                  style={styles.addButton}
                >
                  Add Client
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
  actions: {
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  sendButton: {
    backgroundColor: '#ff0000',
  },
  clientList: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButton: {
    marginLeft: 8,
  },
});
