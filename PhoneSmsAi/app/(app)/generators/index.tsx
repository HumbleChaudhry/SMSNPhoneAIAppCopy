import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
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
import {
  generateAIResponse,
  MessageType,
  MessageContext,
} from '../../../src/services/ai';
import { messageService } from '../../../src/services/message.service';
import { supabase } from '../../../lib/supabase';
import { useRouter } from 'expo-router';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { useCompanyKnowledgeCheck } from '../../../src/components/CompanyKnowledgeCheck';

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
};

interface Generator {
  id: string;
  name: string;
  prompt: string;
  settings: any;
  is_active: boolean;
  generator_instances: {
    id: string;
    client_id: string;
    client: {
      id: string;
      name: string;
    };
  }[];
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
  company_id: string;
  is_active: boolean;
  last_run?: Date;
  frequency: string;
  settings: Record<string, any>;
  client?: {
    id: string;
    name: string;
  };
}

type FrequencyUnit = 'daily' | 'weekly' | 'monthly' | 'yearly';

interface SupabaseGenerator {
  id: string;
  name: string;
  prompt: string;
  settings: any;
  is_active: boolean;
  generator_instances?: {
    id: string;
    client_id: string;
    client: {
      id: string;
      name: string;
    };
  }[];
}

export default function GeneratorsScreen() {
  const { clients: rawClients } = useClients();
  const clients = rawClients as unknown as Client[];
  const [showNewGenerator, setShowNewGenerator] = useState(false);
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    prompt: '',
    settings: {
      template: 'default',
      frequency: {
        count: 1,
        unit: 'monthly' as FrequencyUnit,
      },
    },
    is_active: true,
  });
  const [generators, setGenerators] = useState<Generator[]>([
    {
      id: '42e0a6c7-2b2b-4390-b18a-6bd02652a8dc',
      name: 'Car Wash Reminder',
      prompt: 'default',
      settings: {
        template: 'default',
        frequency: {
          count: 1,
          unit: 'monthly',
        },
      },
      is_active: true,
      generator_instances: [],
    },
  ]);
  const [showAddClientModal, setShowAddClientModal] = useState(false);
  const [selectedGenerator, setSelectedGenerator] = useState<string | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);
  const [instances, setInstances] = useState<GeneratorInstance[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedInstances, setSelectedInstances] = useState<string[]>([]);
  const [showSendModal, setShowSendModal] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState<string | null>(null);
  const [generatorToDelete, setGeneratorToDelete] = useState<string | null>(
    null
  );
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const { company, lastUpdated } = useCompanyStore();
  const checkKnowledge = useCompanyKnowledgeCheck();

  // Add console log for initial render
  useEffect(() => {
    console.log('=== GeneratorsScreen mounted ===');
    return () => {
      console.log('=== GeneratorsScreen unmounted ===');
    };
  }, []);

  useEffect(() => {
    console.log('=== Effect triggered, company ID:', company?.id);
    // Clear generators when company changes to prevent showing wrong data
    setGenerators([]);
    fetchGenerators();
  }, [company?.id, lastUpdated]);

  const fetchGenerators = async () => {
    console.log(
      '=== Starting fetchGenerators for company:',
      company?.id,
      '==='
    );
    try {
      if (!company?.id) {
        console.log('No company ID, skipping fetch');
        setGenerators([]);
        return;
      }

      setLoading(true);
      setError('');

      // Always force the company_id filter
      const companyId = company.id;
      console.log('Fetching generators for company ID:', companyId);

      const { data, error } = await supabase
        .from('generators')
        .select(
          `
          id,
          name,
          prompt,
          settings,
          is_active,
          generator_instances(
            id,
            client_id,
            clients(
              id,
              name
            )
          )
        `
        )
        .eq('company_id', companyId)
        .order('name');

      console.log('Fetch response data count:', data?.length);

      if (error) throw error;

      // Debug the structure of the data coming from Supabase
      console.log('Sample instance data:', data?.[0]?.generator_instances?.[0]);

      // Fix the client data extraction in the transform function
      const transformedData =
        data?.map((generator: any) => ({
          id: generator.id,
          name: generator.name || 'Unnamed Generator',
          prompt: generator.prompt,
          settings: generator.settings || {},
          is_active: generator.is_active,
          generator_instances: (generator.generator_instances || []).map(
            (instance: any) => {
              // Debug the specific instance structure
              console.log('Processing instance:', instance);

              // Get client data from the proper location in the structure
              // Instead of using the clients array, try accessing the client directly
              return {
                id: instance.id,
                client_id: instance.client_id,
                client: {
                  id: instance.client_id,
                  // Fetch actual client name directly from the clients object
                  name:
                    instance.clients?.[0]?.name ||
                    clients.find((c) => c.id === instance.client_id)?.name ||
                    '',
                },
              };
            }
          ),
        })) || [];

      console.log(
        'Setting generators for company:',
        companyId,
        'count:',
        transformedData.length
      );

      // Explicitly set generators to empty array if no data
      if (!data || data.length === 0) {
        setGenerators([]);
      } else {
        setGenerators(transformedData);
      }
    } catch (err) {
      console.error('Error fetching generators:', err);
      setError('Failed to load generators');
      // Clear generators on error to avoid showing incorrect data
      setGenerators([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(async () => {
    console.log('=== Manual refresh triggered ===');
    setRefreshing(true);
    // Clear generators before fetching to prevent showing stale data
    setGenerators([]);
    await fetchGenerators();
  }, [company?.id]);

  const handleCreateGenerator = async () => {
    try {
      const { data, error } = await supabase
        .from('generators')
        .insert({
          name: formData.name,
          prompt: formData.prompt,
          settings: formData.settings,
          is_active: formData.is_active,
        })
        .select()
        .single();

      if (error) throw error;

      setGenerators((prev) => [...prev, data]);
      setShowNewGenerator(false);
      setFormData({
        name: '',
        prompt: '',
        settings: {
          template: 'default',
          frequency: {
            count: 1,
            unit: 'monthly',
          },
        },
        is_active: true,
      });
    } catch (err) {
      console.error('Error creating generator:', err);
    }
  };

  const handleSendNow = async (generator: Generator) => {
    try {
      // Get all active instances for this generator
      const activeInstances =
        generator.generator_instances?.filter((i) => i.is_active) || [];
      if (activeInstances.length === 0) return;

      for (const instance of activeInstances) {
        const client = clients.find((c) => c.id === instance.client_id);
        if (!client) continue;

        const { data: lastMessage } = await supabase
          .from('messages')
          .select('body')
          .eq('client_id', instance.client_id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        const response = await generateAIResponse(
          '',
          MessageType.WASH_REMINDER,
          {
            clientId: instance.client_id,
            clientName: client.name,
            last_run: instance.last_run
              ? new Date(instance.last_run)
              : undefined,
            carDetails: client.car,
            timeOfDay:
              new Date().getHours() < 12
                ? 'morning'
                : new Date().getHours() < 17
                ? 'afternoon'
                : 'evening',
            lastMessage: lastMessage?.body,
          }
        );

        // Send message to single client
        await messageService.sendMessage({
          content: response,
          clientIds: [instance.client_id],
        });

        // Update instance last_run
        await supabase
          .from('generator_instances')
          .update({ last_run: new Date().toISOString() })
          .eq('id', instance.id);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleToggle = (generator: Generator) => {
    // TODO: Implement toggle logic
  };

  const handleRemoveClient = async (generatorId: string, clientId: string) => {
    try {
      const { error } = await supabase
        .from('generator_instances')
        .delete()
        .eq('generator_id', generatorId)
        .eq('client_id', clientId);

      if (error) throw error;

      // Update local state
      setGenerators((prev) =>
        prev.map((g) => {
          if (g.id === generatorId) {
            return {
              ...g,
              generator_instances:
                g.generator_instances?.filter(
                  (i) => i.client?.id !== clientId
                ) || [],
            };
          }
          return g;
        })
      );
    } catch (err) {
      console.error('Error removing client:', err);
    }
  };

  const handleShowAddClientModal = (generatorId: string) => {
    setSelectedGenerator(generatorId);
    setShowAddClientModal(true);

    // Get existing clients from generator_instances
    const currentGenerator = generators.find((g) => g.id === generatorId);
    const existingClientIds =
      currentGenerator?.generator_instances
        ?.map((i) => i.client?.id)
        .filter(Boolean) || [];

    // Filter out clients that are already in generator_instances
    const availableClients = clients.filter(
      (c) => !existingClientIds.includes(c.id)
    );
    setFilteredClients(availableClients);

    setSelectedClients([]);
    setSelectAll(false);
  };

  const handleAddClients = async () => {
    try {
      console.log('=== START handleAddClients ===');
      console.log('Initial params:', { selectedGenerator, selectedClients });

      if (!selectedGenerator || selectedClients.length === 0) {
        console.log('Missing required params, exiting');
        return;
      }

      console.log('Fetching client company_id...');
      const { data: client, error: clientError } = await supabase
        .from('clients')
        .select('company_id, name') // Also get name for local state
        .eq('id', selectedClients[0])
        .single();

      console.log('Client query result:', { client, error: clientError });

      // Create new instances
      const newInstances = selectedClients.map((clientId) => ({
        generator_id: selectedGenerator,
        client_id: clientId,
        company_id: client?.company_id,
        is_active: true,
        settings: {},
        frequency: '1 mon',
      }));

      console.log(
        'Created newInstances payload:',
        JSON.stringify(newInstances, null, 2)
      );

      // Try upsert instead of insert
      console.log('Attempting upsert into generator_instances...');
      const { data: upsertData, error: upsertError } = await supabase
        .from('generator_instances')
        .upsert(newInstances);

      console.log('Upsert response:', { data: upsertData, error: upsertError });

      if (upsertError) throw upsertError;

      // Update local state
      setGenerators((prev) =>
        prev.map((g) => {
          if (g.id === selectedGenerator) {
            return {
              ...g,
              generator_instances: [
                ...(g.generator_instances || []),
                ...selectedClients.map((clientId) => ({
                  id: clientId,
                  generator_id: selectedGenerator,
                  client_id: clientId,
                  company_id: client?.company_id,
                  is_active: true,
                  settings: {},
                  frequency: '1 mon',
                  client: {
                    id: clientId,
                    name: clients.find((c) => c.id === clientId)?.name || '',
                  },
                })),
              ],
            };
          }
          return g;
        })
      );

      setShowAddClientModal(false);
      setSelectedClients([]);
      setSelectAll(false);
    } catch (err) {
      // Better error handling
      const error = err as Error;
      console.error('DETAILED ERROR:', {
        message: error.message,
        name: error.name,
        cause: error.cause,
      });

      // Add user-friendly error message
      setError('Failed to add clients. Please try again.');
    }
  };

  const onSearch = (query: string) => {
    setSearchQuery(query);
    if (!selectedGenerator) return;

    const filtered = clients.filter((client) =>
      client.name.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredClients(filtered);
  };

  const toggleInstance = async (instanceId: string) => {
    const instance = instances.find((i) => i.id === instanceId);
    if (!instance) return;

    const { error } = await supabase
      .from('generator_instances')
      .update({ is_active: !instance.is_active })
      .eq('id', instanceId);

    if (error) {
      console.error('Error toggling instance:', error);
      return;
    }

    setInstances((prev) =>
      prev.map((i) =>
        i.id === instanceId ? { ...i, is_active: !i.is_active } : i
      )
    );
  };

  const updateInstanceFrequency = async (
    instanceId: string,
    frequency: string
  ) => {
    const { error } = await supabase
      .from('generator_instances')
      .update({ frequency: `${frequency} months` })
      .eq('id', instanceId);

    if (error) {
      console.error('Error updating frequency:', error);
      return;
    }

    setInstances((prev) =>
      prev.map((i) => (i.id === instanceId ? { ...i, frequency } : i))
    );
  };

  const sendIndividual = async (instanceId: string) => {
    const instance = instances.find((i) => i.id === instanceId);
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
        timeOfDay:
          new Date().getHours() < 12
            ? 'morning'
            : new Date().getHours() < 17
            ? 'afternoon'
            : 'evening',
      };

      // Generate and send message
      const response = await generateAIResponse(
        '',
        MessageType.WASH_REMINDER,
        context
      );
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
      setInstances((prev) =>
        prev.map((i) =>
          i.id === instanceId
            ? {
                ...i,
                last_run: new Date(),
              }
            : i
        )
      );
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const sendToAll = async (generatorId: string) => {
    try {
      console.log('Sending to all clients for generator:', generatorId);

      const generator = generators.find((g) => g.id === generatorId);
      if (!generator) {
        console.error('Generator not found');
        return;
      }

      // Get all instance IDs for this generator
      const instances = generator.generator_instances;

      if (!instances || instances.length === 0) {
        console.warn('No clients found for this generator');
        alert('No clients are attached to this generator');
        return;
      }

      // Check company knowledge before proceeding
      await checkKnowledge(company?.id, async () => {
        // Display a loading toast or indicator
        alert(`Sending messages to ${instances.length} clients...`);

        // Process each client in parallel
        const results = await Promise.all(
          instances.map(async (instance) => {
            try {
              if (!instance.client_id || !instance.client.name) {
                console.warn('Missing client data for instance:', instance);
                return {
                  success: false,
                  client_id: instance.client_id,
                  error: 'Missing client data',
                };
              }

              console.log('Processing client:', instance.client.name);

              // Get client details from either the instance or the clients array
              const clientId = instance.client_id;
              const clientName = instance.client.name;

              // Get the company details
              if (!company?.id) {
                console.error('No company ID available');
                return {
                  success: false,
                  client_id: clientId,
                  error: 'No company ID',
                };
              }

              // Fetch company knowledge
              const companyKnowledge = await fetchCompanyKnowledge(company.id);

              // Create a properly structured message context with all required fields
              const messageContext = {
                clientId: clientId,
                clientName: clientName,
                companyId: company.id,
                companyKnowledge: companyKnowledge || {
                  about: '',
                  services: [],
                  policies: '',
                  faqs: [],
                  tone: 'professional',
                },
                lastMessage: null,
                messageHistory: [],
                timeOfDay:
                  new Date().getHours() < 12
                    ? 'morning'
                    : new Date().getHours() < 17
                    ? 'afternoon'
                    : 'evening',
              };

              // Log the structured context for debugging
              console.log(
                'Sending message with context:',
                JSON.stringify(messageContext, null, 2)
              );

              // Get AI response - this returns an object with a response property
              const aiResponse = await generateAIResponse(
                '',
                MessageType.WASH_REMINDER,
                messageContext
              );

              // Extract the response text properly
              const messageContent =
                typeof aiResponse === 'object'
                  ? aiResponse.response
                  : aiResponse;

              // Make sure we have content before sending
              if (!messageContent) {
                console.error('No content returned from AI');
                return {
                  success: false,
                  client_id: clientId,
                  error: 'No content generated',
                };
              }

              // Send the message with properly extracted content
              await messageService.sendMessage({
                content: messageContent,
                clientIds: [clientId],
              });

              console.log('Message sent to client:', clientName);
              return { success: true, client_id: clientId };
            } catch (err) {
              console.error('Error sending to client:', clientId, err);
              return {
                success: false,
                client_id: clientId,
                error: err.message,
              };
            }
          })
        );

        // Show results summary
        const successful = results.filter((r) => r.success).length;
        alert(`Messages sent to ${successful} of ${instances.length} clients`);
      });
    } catch (error) {
      console.error('Error in sendToAll:', error);

      // Check if it's a company knowledge error
      if (error.message && error.message.includes('companyKnowledge')) {
        // The useCompanyKnowledgeCheck hook will handle this error
      } else {
        // Handle other errors
        alert('Failed to send messages: ' + error.message);
      }
    }
  };

  const toggleSelectAll = () => {
    setSelectAll(!selectAll);
    if (!selectAll) {
      // Select all filtered clients
      setSelectedClients(filteredClients.map((c) => c.id));
    } else {
      // Deselect all
      setSelectedClients([]);
    }
  };

  const toggleClient = (clientId: string) => {
    setSelectedClients((prev) =>
      prev.includes(clientId)
        ? prev.filter((id) => id !== clientId)
        : [...prev, clientId]
    );
  };

  const handleDeleteGenerator = async () => {
    if (!generatorToDelete) return;

    try {
      const { error } = await supabase
        .from('generators')
        .delete()
        .eq('id', generatorToDelete);

      if (error) throw error;

      setGenerators((prev) => prev.filter((g) => g.id !== generatorToDelete));
      setGeneratorToDelete(null);
    } catch (err) {
      console.error('Error deleting generator:', err);
    }
  };

  const handleGeneratorSelect = (generator) => {
    router.push(`/generators/${generator.id}`);
  };

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#8F0B0B" />
          <Text style={styles.loadingText}>Loading generators...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <Button
            mode="contained"
            onPress={fetchGenerators}
            style={styles.retryButton}
          >
            Retry
          </Button>
        </View>
      );
    }

    if (generators.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons
            name="robot-outline"
            size={64}
            color="#8F0B0B"
          />
          <Text style={styles.emptyText}>No automated generators yet</Text>
          <Text style={styles.emptySubText}>
            Create your first generator to automate client messages
          </Text>
          <Button
            mode="contained"
            onPress={() => router.push('/generators/new')}
            style={styles.createButton}
            icon="plus"
          >
            Create New Generator
          </Button>
        </View>
      );
    }

    return (
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#8f0b0b']}
            tintColor="#8f0b0b"
            progressViewOffset={20}
          />
        }
      >
        {generators.map((generator) => (
          <Card
            key={generator.id}
            style={styles.card}
            onPress={() => handleGeneratorSelect(generator)}
          >
            <Card.Content>
              <View style={styles.cardHeader}>
                <View>
                  <Text variant="titleLarge">{generator.name}</Text>
                  <Text variant="bodyMedium" style={styles.type}>
                    Frequency: {generator.settings?.frequency?.count || 1}{' '}
                    {generator.settings?.frequency?.unit || 'month'}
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
                      title="View Details"
                      leadingIcon="eye"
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
                    value={generator.is_active}
                    onValueChange={() => handleToggle(generator)}
                    color="#8f0b0b"
                  />
                </View>
              </View>

              <Text variant="bodySmall" style={styles.promptPreview}>
                Prompt:{' '}
                {generator.prompt
                  ? generator.prompt
                  : 'No prompt set'}
              </Text>

              <View style={styles.actions}>
                <Button
                  mode="contained"
                  onPress={() => sendToAll(generator.id)}
                  style={[styles.button, { backgroundColor: '#8f0b0b' }]}
                >
                  Send Now To All
                </Button>
              </View>

              <View style={styles.clientSection}>
                <Text variant="titleMedium" style={styles.sectionTitle}>
                  Clients
                </Text>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.chipScroll}
                >
                  {generator.generator_instances?.map((instance) => (
                    <Chip
  key={`${generator.id}-${instance.client.id}`}
  onPress={() =>
    router.push(`/clients/${instance.client.id}/generators/${generator.id}`)
  }
  onClose={() => handleRemoveClient(generator.id, instance.client.id)}
  style={styles.clientChip}          // ↖︎ background
  textStyle={styles.clientChipText}  // ↖︎ label text
  /** provide your own close icon so you control its colour */
  closeIcon={({ size }) => (
    <MaterialCommunityIcons name="close" size={size} color="#fff" />
  )}
>
  {instance.client.name}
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
    );
  };

  return (
    <View style={styles.container}>
      {renderContent()}

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => router.push('/generators/new')}
        color="#FFFFFF"
      />

      <Portal>
        <Modal
          visible={showNewGenerator}
          onDismiss={() => setShowNewGenerator(false)}
          contentContainerStyle={styles.modal}
        >
          <View style={styles.modalContent}>
            <Text variant="titleLarge" style={styles.modalTitle}>
              Create New Generator
            </Text>

            <TextInput
              label="Name"
              value={formData.name}
              onChangeText={(text) =>
                setFormData((prev) => ({ ...prev, name: text }))
              }
              style={styles.input}
              mode="outlined"
            />

            <TextInput
              label="Prompt"
              value={formData.prompt}
              onChangeText={(text) =>
                setFormData((prev) => ({ ...prev, prompt: text }))
              }
              style={styles.input}
              mode="outlined"
              multiline
              numberOfLines={4}
              placeholder="Enter your custom prompt for the AI..."
            />

            <View style={styles.frequencySection}>
              <Text variant="bodyMedium">Frequency</Text>
              <View style={styles.frequencyRow}>
                <TextInput
                  label="Count"
                  value={formData.settings.frequency.count.toString()}
                  onChangeText={(text) => {
                    const count = parseInt(text) || 1;
                    setFormData((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        frequency: { ...prev.settings.frequency, count },
                      },
                    }));
                  }}
                  keyboardType="numeric"
                  style={styles.countInput}
                  mode="outlined"
                />
                <List.Accordion
                  title={formData.settings.frequency.unit}
                  style={styles.unitSelector}
                >
                  {['daily', 'weekly', 'monthly', 'yearly'].map((unit) => (
                    <List.Item
                      key={unit}
                      title={unit}
                      onPress={() => {
                        setFormData((prev) => ({
                          ...prev,
                          settings: {
                            ...prev.settings,
                            frequency: {
                              ...prev.settings.frequency,
                              unit: unit as FrequencyUnit,
                            },
                          },
                        }));
                      }}
                    />
                  ))}
                </List.Accordion>
              </View>
            </View>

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
              {filteredClients.map((client) => (
                <View key={client.id} style={styles.checkboxContainer}>
                  <View style={styles.checkboxRow}>
                    <Checkbox
                      status={
                        selectedClients.includes(client.id)
                          ? 'checked'
                          : 'unchecked'
                      }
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
                style={[
                  styles.addSelectedButton,
                  { backgroundColor: '#8f0b0b' },
                ]}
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
              {instances.map((instance) => (
                <Checkbox.Item
                  key={instance.id}
                  label={instance.client?.name || ''}
                  status={
                    selectedInstances.includes(instance.id)
                      ? 'checked'
                      : 'unchecked'
                  }
                  onPress={() => {
                    setSelectedInstances((prev) =>
                      prev.includes(instance.id)
                        ? prev.filter((id) => id !== instance.id)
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
              style={{ backgroundColor: '#8F0B0B' }}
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
  listContent: {
    paddingTop: 10,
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
    backgroundColor: '#8F0B0B',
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
    backgroundColor: 'rgba(143, 11, 11, 0.7)',
    color: 'white',
  },
  clientChipText: {
    color: '#fff',                // label text colour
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
    backgroundColor: '#8F0B0B',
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
  frequencySection: {
    marginBottom: 16,
  },
  frequencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countInput: {
    marginRight: 8,
  },
  unitSelector: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  errorText: {
    color: '#8F0B0B',
    marginBottom: 10,
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: '#8F0B0B',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    color: '#333',
  },
  emptySubText: {
    fontSize: 14,
    textAlign: 'center',
    color: '#666',
    marginVertical: 8,
    maxWidth: '80%',
  },
  createButton: {
    marginTop: 20,
    backgroundColor: '#8F0B0B',
  },
});

const fetchCompanyKnowledge = async (companyId) => {
  try {
    const { data, error } = await supabase
      .from('companies')
      .select('knowledge')
      .eq('id', companyId)
      .single();

    if (error) throw error;
    return (
      data?.knowledge || {
        about: '',
        services: [],
        policies: '',
        faqs: [],
        tone: 'professional',
      }
    );
  } catch (err) {
    console.error('Error fetching company knowledge:', err);
    return null;
  }
};
