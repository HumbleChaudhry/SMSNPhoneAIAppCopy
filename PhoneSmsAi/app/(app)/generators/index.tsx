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
  Checkbox,
  IconButton,
  Menu,
  Dialog,
} from 'react-native-paper';
import { useClients } from '../../../contexts/ClientContext';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { generateAIResponse, MessageType, MessageContext } from '../../../src/services/ai';
import { messageService } from '../../../src/services/message.service';
import { supabase } from '../../../lib/supabase';
import { useRouter } from 'expo-router';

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
  prompt: string;
  frequency: string;
  clientId: string;
  clientName: string;
  settings: {
    template: string;
  };
  company_id: string;
  last_run?: Date | null;
  last_message?: string | null;
  clients?: { id: string; name: string }[];
  client_ids?: string[];
  isActive: boolean;
  generator_instances?: GeneratorInstance[];
}

interface GeneratorClientData {
  client: {
    id: string;
  name: string;
  };
}

interface GeneratorInstance {
  id: string;
  generator_id: string;
  client_id: string;
  is_active: boolean;
  last_run?: Date;
  frequency: string;
  settings: Record<string, any>;
  client?: {
    id: string;
    name: string;
  };
}

interface GeneratorFormData {
  name: string;
  prompt: string;
  frequency: string;
  clientId: string;
  clientName: string;
  settings: {
    template: string;
  };
  isActive: boolean;
}

export default function GeneratorsScreen() {
  const { clients: rawClients } = useClients();
  const clients = rawClients as unknown as Client[];
  const [showNewGenerator, setShowNewGenerator] = useState(false);
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [formData, setFormData] = useState<GeneratorFormData>({
    name: '',
    prompt: '',
    frequency: 'daily',
    clientId: clients[0]?.id || '',
    clientName: clients[0]?.name || 'Test Client',
    settings: {
      template: 'default',
    },
    isActive: true,
  });
  const [generators, setGenerators] = useState<Generator[]>([
    {
      id: '42e0a6c7-2b2b-4390-b18a-6bd02652a8dc',
      name: 'Car Wash Reminder',
      prompt: 'default',
      frequency: 'daily',
      clientId: clients[0]?.id || '',
      clientName: clients[0]?.name || 'Test Client',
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
  const [instances, setInstances] = useState<GeneratorInstance[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedInstances, setSelectedInstances] = useState<string[]>([]);
  const [showSendModal, setShowSendModal] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState<string | null>(null);
  const [generatorToDelete, setGeneratorToDelete] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const fetchGenerators = async () => {
      const { data: generatorsData, error: generatorsError } = await supabase
        .from('generators')
        .select(`
          *,
          generator_instances (
            *,
            client:clients (
              id,
              name
            )
          )
        `);

      if (generatorsError) {
        console.error('Error fetching generators:', generatorsError);
        return;
      }

      setGenerators(generatorsData);
    };

    fetchGenerators();
  }, []);

  const handleCreateGenerator = async () => {
    try {
      const { data, error } = await supabase
        .from('generators')
        .insert({
          name: formData.name,
          prompt: formData.prompt,
          frequency: formData.frequency,
          clientId: formData.clientId,
          clientName: formData.clientName,
          settings: formData.settings,
          company_id: clients[0]?.company_id || '',
          isActive: true
        })
        .select()
        .single();

      if (error) throw error;

      setGenerators(prev => [...prev, data]);
      setShowNewGenerator(false);
      setFormData({
        name: '',
        prompt: '',
        frequency: 'daily',
        clientId: clients[0]?.id || '',
        clientName: clients[0]?.name || 'Test Client',
        settings: {
          template: 'default',
        },
        isActive: true,
      });
    } catch (err) {
      console.error('Error creating generator:', err);
    }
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
    try {
      const { error } = await supabase
        .from('generator_instances')
        .delete()
        .eq('generator_id', generatorId)
        .eq('client_id', clientId);

      if (error) throw error;

      // Update local state
      setGenerators(prev => 
        prev.map(g => g.id === generatorId ? {
          ...g,
          generator_instances: g.generator_instances?.filter(i => i.client_id !== clientId)
        } : g)
      );
    } catch (error) {
      console.error('Error removing client:', error);
    }
  };

  const handleShowAddClientModal = (generatorId: string) => {
    setSelectedGenerator(generatorId);
    setShowAddClientModal(true);
    
    // Get current generator's client IDs
    const currentGenerator = generators.find(g => g.id === generatorId);
    const existingClientIds = currentGenerator?.generator_instances?.map(i => i.client_id) || [];
    
    // Set filtered clients to all clients
    setFilteredClients(clients);
    
    // Pre-select existing clients
    setSelectedClients(existingClientIds);
    
    // Set selectAll if all clients are selected
    setSelectAll(existingClientIds.length === clients.length);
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
      client.name.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredClients(filtered);
  };

  const toggleInstance = async (instanceId: string) => {
    const instance = instances.find(i => i.id === instanceId);
    if (!instance) return;

    const { error } = await supabase
      .from('generator_instances')
      .update({ is_active: !instance.is_active })
      .eq('id', instanceId);

    if (error) {
      console.error('Error toggling instance:', error);
      return;
    }

    setInstances(prev => 
      prev.map(i => i.id === instanceId ? { ...i, is_active: !i.is_active } : i)
    );
  };

  const updateInstanceFrequency = async (instanceId: string, frequency: string) => {
    const { error } = await supabase
      .from('generator_instances')
      .update({ frequency: `${frequency} months` })
      .eq('id', instanceId);

    if (error) {
      console.error('Error updating frequency:', error);
      return;
    }

    setInstances(prev =>
      prev.map(i => i.id === instanceId ? { ...i, frequency } : i)
    );
  };

  const sendIndividual = async (instanceId: string) => {
    const instance = instances.find(i => i.id === instanceId);
    if (!instance) return;

    try {
      // Get client context
      const { data: clientData } = await supabase
        .from('clients')
        .select('*')
        .eq('id', instance.client_id)
        .single();

      if (!clientData) return;

      // Prepare message context
      const context = {
        clientId: clientData.id,
        clientName: clientData.name,
        last_run: instance.last_run ? new Date(instance.last_run) : undefined,
        carDetails: clientData.car,
        timeOfDay: new Date().getHours() < 12 ? 'morning' : 
                  new Date().getHours() < 17 ? 'afternoon' : 'evening',
      };

      // Generate and send message
      const response = await generateAIResponse('', MessageType.WASH_REMINDER, context);
      await messageService.sendMessage({
        content: response,
        clientIds: [instance.client_id],
      });

      // Update instance
      const { error } = await supabase
        .from('generator_instances')
        .update({
          last_run: new Date().toISOString(),
        })
        .eq('id', instanceId);

      if (error) throw error;

      // Update local state
      setInstances(prev => prev.map(i => 
        i.id === instanceId ? {
          ...i,
          last_run: new Date(),
        } : i
      ));
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const sendToAll = async (generatorId: string) => {
    const generator = generators.find(g => g.id === generatorId);
    if (!generator || !generator.generator_instances) return;

    // Get only active instances
    const activeInstances = generator.generator_instances.filter(instance => instance.is_active);
    
    try {
      for (const instance of activeInstances) {
        // Get client data
        const { data: clientData } = await supabase
          .from('clients')
          .select('*')
          .eq('id', instance.client_id)
          .single();

        if (!clientData) continue;

        // Prepare message context
        const context = {
          clientId: clientData.id,
          clientName: clientData.name,
          last_run: instance.last_run ? new Date(instance.last_run) : undefined,
          carDetails: clientData.car,
          timeOfDay: new Date().getHours() < 12 ? 'morning' : 
                    new Date().getHours() < 17 ? 'afternoon' : 'evening',
        };

        // Generate and send message
        const response = await generateAIResponse('', MessageType.WASH_REMINDER, context);
        await messageService.sendMessage({
          content: response,
          clientIds: [instance.client_id],
        });

        // Update instance last_run
        const { error } = await supabase
          .from('generator_instances')
          .update({
            last_run: new Date().toISOString(),
          })
          .eq('id', instance.id); 

        if (error) throw error;
      }

      // Update local state
      setGenerators(prev => 
        prev.map(g => g.id === generatorId ? {
          ...g,
          generator_instances: g.generator_instances?.map(instance => ({
            ...instance,
            last_run: instance.is_active ? new Date() : instance.last_run
          }))
        } : g)
      );
    } catch (error) {
      console.error('Error sending messages:', error);
    }
  };

  const toggleSelectAll = () => {
    setSelectAll(!selectAll);
    if (!selectAll) {
      // Select all filtered clients
      setSelectedClients(filteredClients.map(c => c.id));
    } else {
      // Deselect all
      setSelectedClients([]);
    }
  };

  const toggleClient = (clientId: string) => {
    setSelectedClients(prev =>
      prev.includes(clientId)
        ? prev.filter(id => id !== clientId)
        : [...prev, clientId]
    );
  };

  const handleAddClients = async () => {
    if (!selectedGenerator || selectedClients.length === 0) return;

    const currentGenerator = generators.find(g => g.id === selectedGenerator);
    const existingClientIds = currentGenerator?.generator_instances?.map(i => i.client_id) || [];
    
    // Only add clients that aren't already in the generator
    const newClientIds = selectedClients.filter(id => !existingClientIds.includes(id));

    if (newClientIds.length === 0) {
      setShowAddClientModal(false);
      setSelectedClients([]);
      setSelectAll(false);
      return;
    }

    const newInstances = newClientIds.map(clientId => ({
      generator_id: selectedGenerator,
      client_id: clientId,
      is_active: true,
      frequency: '1 month',
      settings: {},
      company_id: generators.find(g => g.id === selectedGenerator)?.company_id
    }));

    const { data, error } = await supabase
      .from('generator_instances')
      .insert(newInstances)
      .select('*, client:clients(id, name)');

    if (error) {
      console.error('Error adding clients:', error);
      return;
    }

    setGenerators(prev => 
      prev.map(g => g.id === selectedGenerator ? {
        ...g,
        generator_instances: [...(g.generator_instances || []), ...(data || [])]
      } : g)
    );

    setShowAddClientModal(false);
    setSelectedClients([]);
    setSelectAll(false);
  };

  const handleDeleteGenerator = async () => {
    if (!generatorToDelete) return;

    try {
      const { error } = await supabase
        .from('generators')
        .delete()
        .eq('id', generatorToDelete);

      if (error) throw error;

      setGenerators(prev => prev.filter(g => g.id !== generatorToDelete));
      setGeneratorToDelete(null);
    } catch (err) {
      console.error('Error deleting generator:', err);
    }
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
                  <Text variant="bodyMedium" style={styles.type}>
                    Frequency: {generator.frequency}
                  </Text>
                </View>
                <View style={styles.cardActions}>
                  <Menu
                    visible={selectedMenu === generator.id}
                    onDismiss={() => setSelectedMenu(null)}
                    anchor={
                      <IconButton
                        icon="dots-vertical"
                        onPress={() => setSelectedMenu(generator.id)}
                      />
                    }
                  >
                    <Menu.Item
                      title="Edit"
                      onPress={() => {
                        setSelectedMenu(null);
                        router.push(`/generators/${generator.id}`);
                      }}
                    />
                    <Menu.Item
                      title="Delete"
                      onPress={() => {
                        setSelectedMenu(null);
                        setGeneratorToDelete(generator.id);
                      }}
                    />
                  </Menu>
                  <Switch
                    value={generator.isActive}
                    onValueChange={() => handleToggle(generator)}
                  />
                </View>
              </View>

              <Text variant="bodySmall" style={styles.promptPreview}>
                Prompt: {generator.prompt ? generator.prompt.substring(0, 100) + '...' : 'No prompt set'}
              </Text>

              <View style={styles.actions}>
                <Button
                  mode="contained"
                  onPress={() => sendToAll(generator.id)}
                  style={[styles.button, { backgroundColor: '#ff0000' }]}
                >
                  Send Now To All
                </Button>
              </View>

              <View style={styles.clientSection}>
                <Text variant="titleMedium" style={styles.sectionTitle}>Clients</Text>
                
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                  {generator.generator_instances?.map(instance => (
                    <Chip
                      key={instance.id}
                      onPress={() => router.push(`/clients/${instance.client_id}/generators/${generator.id}`)}
                      style={styles.clientChip}
                    >
                      {instance.client?.name}
                    </Chip>
                  ))}
                  
                  <IconButton
                    icon="plus"
                    size={20}
                    onPress={() => handleShowAddClientModal(generator.id)}
                    style={[styles.addButton, { padding: 0 }]}
                  />
                </ScrollView>
              </View>
            </Card.Content>
          </Card>
        ))}
      </ScrollView>

      <FAB
        icon="plus"
        onPress={() => router.push('/generators/new')}
        style={styles.fab}
      />

      <Portal>
        <Modal
          visible={showNewGenerator}
          onDismiss={() => setShowNewGenerator(false)}
          contentContainerStyle={styles.modal}
        >
          <View style={styles.modalContent}>
            <Text variant="titleLarge" style={styles.modalTitle}>Create New Generator</Text>
            
            <TextInput
              label="Name"
              value={formData.name}
              onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
              style={styles.input}
              mode="outlined"
            />

            <TextInput
              label="Prompt"
              value={formData.prompt}
              onChangeText={(text) => setFormData(prev => ({ ...prev, prompt: text }))}
              style={styles.input}
              mode="outlined"
              multiline
              numberOfLines={4}
              placeholder="Enter your custom prompt for the AI..."
            />

            <TextInput
              label="Frequency"
              value={formData.frequency}
              onChangeText={(text) => setFormData(prev => ({ ...prev, frequency: text }))}
              style={styles.input}
              mode="outlined"
              placeholder="daily, weekly, monthly..."
            />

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
                disabled={!formData.name.trim() || !formData.prompt.trim()}
              >
                Create
              </Button>
            </View>
          </View>
        </Modal>
      </Portal>

      <Portal>
        <Modal
          visible={showAddClientModal}
          onDismiss={() => {
            setShowAddClientModal(false);
            setSearchQuery('');
            setSelectedClients([]);
          }}
          contentContainerStyle={styles.modal}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text variant="titleLarge">Add Clients</Text>
              <Checkbox.Item
                label="Select All"
                status={selectAll ? 'checked' : 'unchecked'}
                onPress={toggleSelectAll}
                labelStyle={styles.selectAllLabel}
                style={styles.selectAllCheckbox}
              />
            </View>

            <Searchbar
              placeholder="Search clients..."
              onChangeText={onSearch}
              value={searchQuery}
              style={styles.searchBar}
            />

            <ScrollView style={styles.clientList}>
              {filteredClients.map(client => (
                <View key={client.id} style={styles.checkboxContainer}>
                  <View style={styles.checkboxRow}>
                    <Checkbox
                      status={selectedClients.includes(client.id) ? 'checked' : 'unchecked'}
                      onPress={() => toggleClient(client.id)}
                    />
                    <View style={styles.clientInfo}>
                      <Text style={styles.clientName}>{client.name}</Text>
                      <Text style={styles.clientPhone}>{client.phone}</Text>
                      <Text style={styles.clientEmail}>{client.email}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button 
                mode="contained"
                onPress={handleAddClients}
                disabled={selectedClients.length === 0}
                style={[styles.addSelectedButton, { backgroundColor: '#ff0000' }]}
              >
                Add ({selectedClients.length})
              </Button>
            </View>
          </View>
        </Modal>
      </Portal>

      <Portal>
        <Modal
          visible={showSendModal}
          onDismiss={() => {
            setShowSendModal(false);
            setSelectedInstances([]);
          }}
          contentContainerStyle={styles.modal}
        >
          <View style={styles.modalContent}>
            <Text variant="titleLarge">Select Clients to Send To</Text>
            
            <ScrollView style={styles.clientList}>
              {instances.map(instance => (
                <Checkbox.Item
                  key={instance.id}
                  label={instance.client?.name || ''}
                  status={selectedInstances.includes(instance.id) ? 'checked' : 'unchecked'}
                  onPress={() => {
                    setSelectedInstances(prev =>
                      prev.includes(instance.id)
                        ? prev.filter(id => id !== instance.id)
                        : [...prev, instance.id]
                    );
                  }}
                />
              ))}
            </ScrollView>

            <Button 
              mode="contained"
              onPress={async () => {
                for (const instanceId of selectedInstances) {
                  await sendIndividual(instanceId);
                }
                setShowSendModal(false);
                setSelectedInstances([]);
              }}
              style={{ backgroundColor: '#ff0000' }}
              disabled={selectedInstances.length === 0}
            >
              Send to Selected ({selectedInstances.length})
            </Button>
          </View>
        </Modal>
      </Portal>

      <Portal>
        <Dialog
          visible={!!generatorToDelete}
          onDismiss={() => setGeneratorToDelete(null)}
        >
          <Dialog.Title>Delete Generator</Dialog.Title>
          <Dialog.Content>
            <Text>Are you sure you want to delete this generator?</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setGeneratorToDelete(null)}>Cancel</Button>
            <Button onPress={handleDeleteGenerator}>Delete</Button>
          </Dialog.Actions>
        </Dialog>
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
  type: {
    color: '#666',
    marginTop: 4,
  },
  details: {
    marginTop: 8,
  },
  actions: {
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  button: {
    backgroundColor: '#ff0000',
  },
  clientSection: {
    marginTop: 16,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  chipScroll: {
    flexDirection: 'row',
  },
  clientChip: {
    marginRight: 8,
  },
  addButton: {
    margin: 0,
    padding: 0,
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
    width: 36,
    height: 36,
  },
  modalTitle: {
    marginBottom: 16,
  },
  clientDetails: {
    fontSize: 12,
    color: '#666',
    marginTop: -8,
    marginLeft: 52,
    marginBottom: 8,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  selectAll: {
    flex: 1,
  },
  addSelectedButton: {
    minWidth: 100,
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
  modalContent: {
    padding: 20,
  },
  searchBar: {
    marginBottom: 16,
  },
  clientList: {
    marginTop: 16,
  },
  checkboxContainer: {
    paddingLeft: 8,
    marginBottom: 4,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  selectAllCheckbox: {
    padding: 0,
    margin: 0,
  },
  selectAllLabel: {
    fontSize: 14,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 8,
  },
  clientInfo: {
    marginLeft: 8,
    flex: 1,
  },
  clientName: {
    fontSize: 16,
    marginBottom: 2,
  },
  clientPhone: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  clientEmail: {
    fontSize: 14,
    color: '#666',
  },
  input: {
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalButton: {
    minWidth: 100,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  promptPreview: {
    marginBottom: 8,
  },
});
