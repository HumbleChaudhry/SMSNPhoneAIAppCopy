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
  Searchbar,
} from 'react-native-paper';
import { useClients } from '../../../contexts/ClientContext';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { generateAIResponse, MessageType, MessageContext } from '../../../src/services/ai';
import { messageService } from '../../../src/services/message.service';
import { supabase } from '../../../lib/supabase';

type Client = {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  car?: {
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
  client_ids?: string[];
}

interface GeneratorClientData {
  client: {
    id: string;
    name: string;
  };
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
  const [showAddClientModal, setShowAddClientModal] = useState(false);
  const [selectedGenerator, setSelectedGenerator] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);

  useEffect(() => {
    const fetchGenerators = async () => {
      // First get generators
      const { data: generatorsData, error: generatorsError } = await supabase
        .from('generators')
        .select('*');

      if (generatorsError) {
        console.error('Error fetching generators:', generatorsError);
        return;
      }

      // Then get all clients referenced in client_ids
      const allClientIds = generatorsData.flatMap(g => g.client_ids || []);
      if (allClientIds.length > 0) {
        const { data: clientsData, error: clientsError } = await supabase
          .from('clients')
          .select('id, name')
          .in('id', allClientIds);

        if (clientsError) {
          console.error('Error fetching clients:', clientsError);
          return;
        }

        // Map clients to generators
        const generatorsWithClients = generatorsData.map(generator => ({
          ...generator,
          clients: (generator.client_ids || [])
            .map((id: string) => clientsData?.find(c => c.id === id))
            .filter(Boolean)
        }));

        setGenerators(generatorsWithClients);
      } else {
        setGenerators(generatorsData);
      }
    };

    fetchGenerators();
  }, []);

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
    const generator = generators.find(g => g.id === generatorId);
    if (!generator) return;

    const { error } = await supabase
      .from('generators')
      .update({ 
        client_ids: (generator.client_ids || []).filter(id => id !== clientId)
      })
      .eq('id', generatorId);

    if (error) {
      console.error('Error removing client:', error);
      return;
    }

    // Update local state
    setGenerators(prev => 
      prev.map(g => g.id === generatorId ? {
        ...g,
        client_ids: (g.client_ids || []).filter(id => id !== clientId),
        clients: g.clients?.filter(c => c.id !== clientId)
      } : g)
    );
  };

  const handleShowAddClientModal = (generatorId: string) => {
    setSelectedGenerator(generatorId);
    setShowAddClientModal(true);
    setFilteredClients(clients.filter(c => 
      !generators.find(g => g.id === generatorId)?.clients?.find(gc => gc.id === c.id)
    ));
  };

  const handleAddClient = async (clientId: string) => {
    if (!selectedGenerator) return;

    const generator = generators.find(g => g.id === selectedGenerator);
    if (!generator) return;

    const { error } = await supabase
      .from('generators')
      .update({ 
        client_ids: [...(generator.client_ids || []), clientId]
      })
      .eq('id', selectedGenerator);

    if (error) {
      console.error('Error adding client:', error);
      return;
    }

    // Update local state
    const client = clients.find(c => c.id === clientId);
    if (client) {
      setGenerators(prev => 
        prev.map(g => g.id === selectedGenerator ? {
          ...g,
          client_ids: [...(g.client_ids || []), clientId],
          clients: [...(g.clients || []), { id: client.id, name: client.name }]
        } : g)
      );
    }

    setShowAddClientModal(false);
  };

  const onSearch = (query: string) => {
    setSearchQuery(query);
    if (!selectedGenerator) return;
    
    const filtered = clients.filter(client => 
      client.name.toLowerCase().includes(query.toLowerCase()) &&
      !generators.find(g => g.id === selectedGenerator)?.clients?.find(gc => gc.id === client.id)
    );
    setFilteredClients(filtered);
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
                <Text style={styles.clientsLabel}>Clients: </Text>
                <View style={styles.chipRow}>
                  {generator.clients?.slice(0, 2).map(client => (
                    <Chip 
                      key={client.id} 
                      onClose={() => removeClientFromGenerator(generator.id, client.id)}
                      style={styles.clientChip}
                    >
                      {client.name}
                    </Chip>
                  ))}
                  {(generator.clients?.length || 0) > 2 && (
                    <Chip style={styles.moreChip}>
                      +{(generator.clients?.length || 0) - 2} more
                    </Chip>
                  )}
                  <MaterialCommunityIcons
                    name="plus-circle"
                    size={24}
                    color="#666"
                    onPress={() => handleShowAddClientModal(generator.id)}
                    style={styles.addIcon}
                  />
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

      <Portal>
        <Modal
          visible={showAddClientModal}
          onDismiss={() => {
            setShowAddClientModal(false);
            setSearchQuery('');
          }}
          contentContainerStyle={styles.modal}
        >
          <Searchbar
            placeholder="Search by name, phone, or email..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchBar}
            autoFocus
          />
          <ScrollView>
            {filteredClients.length === 0 ? (
              <Text style={styles.noResults}>No clients found</Text>
            ) : (
              filteredClients.map((client) => (
                <List.Item
                  key={client.id}
                  title={client.name}
                  description={client.phone ? `${client.phone}${
                    client.email ? ` • ${client.email}` : ''
                  }` : ''}
                  left={(props) => (
                    <List.Icon
                      {...props}
                      icon={generators.find(g => g.id === selectedGenerator)?.clients?.find(c => c.id === client.id) 
                        ? 'checkbox-marked' 
                        : 'checkbox-blank-outline'}
                    />
                  )}
                  onPress={() => {
                    handleAddClient(client.id);
                    setSearchQuery('');
                  }}
                  style={
                    generators.find(g => g.id === selectedGenerator)?.clients?.find(c => c.id === client.id)
                      ? styles.selectedItem
                      : undefined
                  }
                />
              ))
            )}
          </ScrollView>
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
    margin: 20,
    padding: 20,
    borderRadius: 8,
    maxHeight: '80%',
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
  },
  clientsLabel: {
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  clientChip: {
    marginRight: 8,
    marginBottom: 8,
  },
  moreChip: {
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: '#f0f0f0',
  },
  addIcon: {
    marginLeft: 4,
  },
  searchBar: {
    marginBottom: 16,
  },
  noResults: {
    textAlign: 'center',
    padding: 20,
    opacity: 0.5,
  },
  selectedItem: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
  },
});
