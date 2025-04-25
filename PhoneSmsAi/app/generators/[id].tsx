import React, { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, StyleSheet, ActivityIndicator, Pressable, TouchableOpacity, RefreshControl, FlatList, Alert } from 'react-native';
import {
  Text,
  Card,
  Switch,
  Portal,
  Modal,
  TextInput,
  Button,
  Checkbox,
  Searchbar,
  Menu,
  HelperText,
  List,
  IconButton,
} from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useClients } from '../../contexts/ClientContext';
import { generateAIResponse, MessageType } from '../../src/services/ai';
import { PROMPT_TEMPLATES } from '../../src/services/ai/messageTypes';
import { messageService } from '../../src/services/message.service';
import { ThemedSegmentedButtons } from '../../src/components/ThemedSegmentedButtons';
import { useCompanyStore } from '../../src/stores/CompanyStore';

// New file for editing individual generator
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

interface Generator {
  id: string;
  name: string;
  prompt: string;
  settings: {
    template: string;
    frequency: {
      count: number;
      unit: string;
    }
  };
  is_active: boolean;
  generator_instances?: GeneratorInstance[];
}

type PromptMode = 'predefined' | 'custom';

// Add a constant for the brand color
const BRAND_COLOR = '#8f0b0b';

export default function GeneratorDetails() {
  const { id } = useLocalSearchParams();
  const { clients } = useClients();
  const [instances, setInstances] = useState<GeneratorInstance[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [selectAll, setSelectAll] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [groups, setGroups] = useState<{ label: string; value: string }[]>([]);
  const [generator, setGenerator] = useState<Generator | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [promptMode, setPromptMode] = useState<PromptMode>('predefined');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    messageType: MessageType.WASH_REMINDER,
    customPrompt: '',
    frequency: {
      count: 1,
      unit: 'monthly',
    },
    isActive: true,
  });

  useEffect(() => {
    fetchGenerator();
  }, [id]);

  const fetchGenerator = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('generators')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;

      setGenerator(data);

      // Fetch instances with client details
      const { data: instancesData, error: instancesError } = await supabase
        .from('generator_instances')
        .select(
          `
          *,
          client:clients (
            id,
            name
          )
        `
        )
        .eq('generator_id', id);

      if (instancesError) {
        console.error('Error fetching instances:', instancesError);
        return;
      }

      setInstances(instancesData);

      // Fetch groups
      const { data: groupsData, error: groupsError } = await supabase
        .from('groups')
        .select('*');

      if (groupsError) {
        console.error('Error fetching groups:', groupsError);
        return;
      }

      setGroups(groupsData.map((g) => ({ label: g.name, value: g.id })));

      // Check if using predefined template
      const isCustom = !Object.values(MessageType).includes(
        data.prompt as MessageType
      );

      setFormData({
        name: data.name || '',
        messageType: isCustom
          ? MessageType.WASH_REMINDER
          : (data.prompt as MessageType),
        customPrompt: isCustom ? data.prompt : '',
        frequency: {
          count: data.frequency ? parseInt(data.frequency.split(' ')[0]) : 1,
          unit: data.frequency ? data.frequency.split(' ')[1] : 'monthly',
        },
        isActive: data.is_active ?? true,
      });
    } catch (err) {
      console.error('Error fetching generator:', err);
      setError('Failed to load generator');
    } finally {
      setLoading(false);
    }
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

  const handleGroupSelect = async (groupId: string) => {
    // Fetch clients from the selected group
    const { data, error } = await supabase
      .from('group_members')
      .select(
        `
        client_id,
        clients (
          id,
          name
        )
      `
      )
      .eq('group_id', groupId);

    if (error) {
      console.error('Error fetching group members:', error);
      return;
    }

    // Add clients from group to selected clients (if they're not already in the generator)
    const groupClientIds = data
      .map((gm) => gm.client_id)
      .filter((clientId) => !instances.find((i) => i.client_id === clientId));

    setSelectedClients((prev) => [...new Set([...prev, ...groupClientIds])]);
  };

  const handleAddClients = async () => {
    if (selectedClients.length === 0) return;

    // Create generator instances for selected clients
    const newInstances = selectedClients.map((clientId) => ({
      generator_id: id,
      client_id: clientId,
      is_active: true,
      frequency: '1 month',
      settings: {},
    }));

    const { data, error } = await supabase
      .from('generator_instances')
      .insert(newInstances).select(`
        *,
        client:clients (
          id,
          name
        )
      `);

    if (error) {
      console.error('Error adding clients:', error);
      return;
    }

    setInstances((prev) => [...prev, ...(data || [])]);
    hideModal();
  };

  const sendIndividual = async (instanceId: string) => {
    const instance = instances.find((i) => i.id === instanceId);
    if (!instance || !generator) return;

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
        clientId: instance.client_id,
        clientName: clientData.name,
        last_run: instance.last_run ? new Date(instance.last_run) : undefined,
        carDetails: clientData.car,
        timeOfDay:
          new Date().getHours() < 12
            ? 'morning'
            : new Date().getHours() < 17
            ? 'afternoon'
            : 'evening',
        companyId: clientData.companyId,
      };

      // Generate and send message
      const response = await generateAIResponse(
        '',
        generator.prompt as MessageType,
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

  const sendToAll = async () => {
    if (!generator) return;

    const activeInstances = instances.filter((i) => i.is_active);

    for (const instance of activeInstances) {
      await sendIndividual(instance.id);
    }
  };

  const showAddClientsModal = () => {
    setSelectedClients([]);
    setSelectAll(false);
    setShowModal(true);
  };

  const hideModal = () => {
    setShowModal(false);
    setSearchQuery('');
  };

  const toggleSelectAll = () => {
    setSelectAll(!selectAll);
    if (!selectAll) {
      setSelectedClients(clients.map((c) => c.id));
    } else {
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

  const filteredClients = clients.filter(
    (client) =>
      client.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !instances.find((i) => i.client_id === client.id)
  );

  const handleSave = async () => {
    try {
      setLoading(true);
      const { error } = await supabase
        .from('generators')
        .update({
          name: formData.name,
          prompt: promptMode === 'custom' ? formData.customPrompt : formData.messageType,
          settings: {
            ...generator?.settings,
            frequency: {
              count: formData.frequency.count,
              unit: formData.frequency.unit
            }
          },
          is_active: formData.isActive
        })
        .eq('id', id);

      if (error) throw error;
      router.back();
    } catch (err) {
      console.error('Error updating generator:', err);
      setError('Failed to update generator');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Custom Header */}
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left" 
          onPress={() => router.back()} 
        />
        <Text variant="headlineMedium" style={styles.headerTitle}>Generator Details</Text>
        <View style={{width: 48}} />
      </View>
      
      <ScrollView>
        <Card>
          <Card.Content>
            <Text variant="titleLarge">Clients</Text>

            {/* Client List with Individual Settings */}
            {instances.map((instance) => (
              <Card key={instance.id} style={styles.instanceCard}>
                <View style={styles.instanceHeader}>
                  <Text>{instance.client?.name}</Text>
                  <Switch
                    value={instance.is_active}
                    onValueChange={() => toggleInstance(instance.id)}
                  />
                </View>

                <View style={styles.instanceSettings}>
                  <TextInput
                    label="Frequency (months)"
                    value={instance.frequency}
                    onChangeText={(value) =>
                      updateInstanceFrequency(instance.id, value)
                    }
                  />
                  <Button
                    mode="contained"
                    onPress={() => sendIndividual(instance.id)}
                  >
                    Send Now
                  </Button>
                </View>
              </Card>
            ))}

            {/* Add Client Button */}
            <Button
              mode="contained"
              onPress={() => setShowModal(true)}
              style={[styles.addButton, { backgroundColor: BRAND_COLOR }]}
            >
              Add Client
            </Button>

            {/* Send to All Button */}
            <Button
              mode="contained"
              onPress={sendToAll}
              style={[styles.sendAllButton, { backgroundColor: BRAND_COLOR }]}
            >
              Send to All
            </Button>
          </Card.Content>
        </Card>

        {/* Add Clients Modal */}
        <Portal>
          <Modal visible={showModal} onDismiss={hideModal}>
            <View style={styles.modalContent}>
              <Button
                mode="outlined"
                onPress={() => setShowMenu(true)}
                style={styles.groupButton}
              >
                {selectedGroup
                  ? groups.find((g) => g.value === selectedGroup)?.label
                  : 'Select Group'}
              </Button>
              <Menu
                visible={showMenu}
                onDismiss={() => setShowMenu(false)}
                anchor={<View />}
              >
                {groups.map((group) => (
                  <Menu.Item
                    key={group.value}
                    onPress={() => {
                      handleGroupSelect(group.value);
                      setSelectedGroup(group.value);
                      setShowMenu(false);
                    }}
                    title={group.label}
                  />
                ))}
              </Menu>

              <Searchbar
                placeholder="Search clients..."
                onChangeText={setSearchQuery}
                value={searchQuery}
                style={styles.searchBar}
              />

              <Checkbox.Item
                label="Select All"
                status={selectAll ? 'checked' : 'unchecked'}
                onPress={toggleSelectAll}
              />

              <ScrollView style={styles.clientList}>
                {filteredClients.map((client) => (
                  <Checkbox.Item
                    key={client.id}
                    label={client.name}
                    status={
                      selectedClients.includes(client.id)
                        ? 'checked'
                        : 'unchecked'
                    }
                    onPress={() => toggleClient(client.id)}
                  />
                ))}
              </ScrollView>

              <View style={styles.modalActions}>
                <Button
                  mode="outlined"
                  onPress={() => setShowModal(false)}
                  textColor={BRAND_COLOR}
                  buttonColor="transparent"
                >
                  Cancel
                </Button>
                <Button
                  mode="contained"
                  onPress={handleAddClients}
                  disabled={selectedClients.length === 0}
                  style={{ backgroundColor: BRAND_COLOR }}
                >
                  Add Selected Clients
                </Button>
              </View>
            </View>
          </Modal>
        </Portal>

        <Card style={styles.card}>
          <Card.Content>
            <TextInput
              label="Generator Name"
              value={formData.name}
              onChangeText={(text) =>
                setFormData((prev) => ({ ...prev, name: text }))
              }
              style={styles.input}
              mode="outlined"
            />

            <Text variant="titleMedium" style={styles.sectionTitle}>
              Prompt Configuration
            </Text>

            <View style={styles.templateSection}>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                Prompt Type
              </Text>
              <ThemedSegmentedButtons
                value={promptMode}
                onValueChange={(value: string) =>
                  setPromptMode(value as PromptMode)
                }
                buttons={[
                  { value: 'predefined', label: 'Predefined Template' },
                  { value: 'custom', label: 'Custom Prompt' },
                ]}
                style={styles.segmentedButtons}
              />

              {promptMode === 'predefined' ? (
                <View>
                  <Text variant="bodyMedium" style={styles.inputLabel}>
                    Select Message Type:
                  </Text>
                  <List.Accordion
                    title={formData.messageType
                      .split('_')
                      .map(
                        (word) =>
                          word.charAt(0).toUpperCase() +
                          word.slice(1).toLowerCase()
                      )
                      .join(' ')}
                    style={styles.messageTypeSelector}
                  >
                    {Object.values(MessageType).map((type) => (
                      <List.Item
                        key={type}
                        title={type
                          .split('_')
                          .map(
                            (word) =>
                              word.charAt(0).toUpperCase() +
                              word.slice(1).toLowerCase()
                          )
                          .join(' ')}
                        onPress={() => {
                          setFormData((prev) => ({ ...prev, messageType: type }));
                        }}
                      />
                    ))}
                  </List.Accordion>

                  <Card style={styles.previewCard}>
                    <Card.Content>
                      <Text variant="bodySmall">Template Preview:</Text>
                      <Text style={styles.previewText}>
                        {PROMPT_TEMPLATES[formData.messageType]
                          ? PROMPT_TEMPLATES[formData.messageType]({
                              clientName: 'Example Client',
                              clientId: '123',
                              timeOfDay: 'morning',
                              companyId: generator?.companyId || 'preview'
                            })
                          : 'Template preview not available'}
                      </Text>
                    </Card.Content>
                  </Card>
                </View>
              ) : (
                <View style={styles.customSection}>
                  <TextInput
                    label="Custom Prompt"
                    value={formData.customPrompt || ''}
                    onChangeText={(text) =>
                      setFormData((prev) => ({ ...prev, customPrompt: text }))
                    }
                    multiline
                    numberOfLines={6}
                    style={styles.promptInput}
                    mode="outlined"
                    placeholder="Enter your custom prompt template..."
                  />
                  <HelperText type="info">
                    Use {'{clientName}'}, {'{timeOfDay}'}, etc. as variables in
                    your template
                  </HelperText>
                </View>
              )}
            </View>

            <TextInput
              label="Frequency"
              value={
                formData.frequency.count.toString() +
                ' ' +
                formData.frequency.unit
              }
              onChangeText={(text) => {
                const [count, unit] = text.split(' ');
                setFormData((prev) => ({
                  ...prev,
                  frequency: {
                    count: parseInt(count) || 1,
                    unit: unit as 'daily' | 'weekly' | 'monthly' | 'yearly',
                  },
                }));
              }}
              style={styles.input}
              mode="outlined"
              placeholder="daily, weekly, monthly..."
            />

            <View style={styles.switchRow}>
              <Text>Active</Text>
              <Switch
                value={formData.isActive}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, isActive: value }))
                }
              />
            </View>

            {error ? <HelperText type="error">{error}</HelperText> : null}

            <View style={styles.actions}>
              <Button
                mode="outlined"
                onPress={() => router.back()}
                style={styles.button}
                textColor={BRAND_COLOR}
                buttonColor="transparent"
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={handleSave}
                loading={loading}
                disabled={
                  loading ||
                  !formData?.name?.trim() ||
                  (promptMode === 'custom' && !formData?.customPrompt?.trim())
                }
                style={{ backgroundColor: '#8F0B0B' }}
              >
                Save Changes
              </Button>
            </View>
          </Card.Content>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 50, // Add safe area padding for iOS
    paddingBottom: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    textAlign: 'center',
  },
  instanceCard: {
    marginVertical: 8,
  },
  instanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  instanceSettings: {
    gap: 8,
  },
  sendAllButton: {
    marginTop: 16,
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 8,
    maxHeight: '80%',
  },
  searchBar: {
    marginBottom: 16,
  },
  clientList: {
    maxHeight: 200,
  },
  addButton: {
    marginTop: 16,
  },
  groupButton: {
    marginBottom: 16,
  },
  card: {
    margin: 16,
  },
  input: {
    marginBottom: 16,
  },
  sectionTitle: {
    marginTop: 16,
    marginBottom: 8,
  },
  segmentedButtons: {
    marginBottom: 16,
  },
  messageTypeSelector: {
    backgroundColor: 'white',
    marginBottom: 16,
  },
  inputLabel: {
    marginTop: 16,
    marginBottom: 8,
  },
  templateSection: {
    marginBottom: 16,
  },
  customSection: {
    marginBottom: 16,
  },
  promptInput: {
    marginTop: 8,
  },
  previewCard: {
    marginTop: 8,
    backgroundColor: '#f8f8f8',
  },
  previewText: {
    marginTop: 8,
    fontStyle: 'italic',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  button: {
    minWidth: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
});
