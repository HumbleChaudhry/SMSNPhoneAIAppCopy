import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import {
  Text,
  Button,
  Card,
  ActivityIndicator,
  Portal,
  Dialog,
  IconButton,
  Switch,
  TextInput,
} from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { supabase } from '../../../../../lib/supabase';
import { generateAIResponse } from '../../../../../src/services/ai';
import { messageService } from '../../../../../src/services/message.service';
import { MessageContext, MessageType } from '../../../../../src/services/ai/messageTypes';
import { useCompanyKnowledgeCheck } from '../../../../../src/components/CompanyKnowledgeCheck';
import { useCompanyStore } from '../../../../../src/stores/CompanyStore';

interface GeneratorInstance {
  id: string;
  generator_id: string;
  client_id: string;
  is_active: boolean;
  last_run?: Date;
  next_run?: Date;
  frequency: string;
  settings: Record<string, any>;
  messages?: {
    id: string;
    content: string;
    created_at: string;
    status: string;
  }[];
  generator?: {
    name: string;
    type: string;
    settings: Record<string, any>;
  };
  client?: {
    id: string;
    name: string;
  };
}

export default function ClientGeneratorScreen() {
  const { id: clientId, generatorId } = useLocalSearchParams();
  const [instance, setInstance] = useState<GeneratorInstance | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [frequency, setFrequency] = useState('1');
  const [nextRunDate, setNextRunDate] = useState<string>('');
  const [error, setError] = useState('');
  const { company } = useCompanyStore();
  const checkKnowledge = useCompanyKnowledgeCheck();

  useEffect(() => {
    fetchGeneratorInstance();
  }, [clientId, generatorId]);

  const fetchGeneratorInstance = async () => {
    try {
      const { data, error } = await supabase
        .from('generator_instances')
        .select(`
          *,
          generator:generators (
            name,
            type,
            settings
          ),
          client:clients (
            id,
            name
          )
        `)
        .eq('client_id', clientId)
        .eq('generator_id', generatorId)
        .single();

      if (error) throw error;

      setInstance(data);
      if (data) {
        setFrequency(data.frequency.split(' ')[0]);
        setNextRunDate(data.next_run || '');
      }
    } catch (err) {
      console.error('Error fetching generator instance:', err);
      setError('Failed to load generator details');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async () => {
    if (!instance) return;

    try {
      const { error } = await supabase
        .from('generator_instances')
        .update({ is_active: !instance.is_active })
        .eq('id', instance.id);

      if (error) throw error;

      setInstance(prev => prev ? { ...prev, is_active: !prev.is_active } : null);
    } catch (err) {
      console.error('Error toggling generator:', err);
      setError('Failed to update generator status');
    }
  };

  const handleSendNow = async () => {
    if (!instance) return;
    
    try {
      setShowSendDialog(true);
      
      // Check company knowledge before sending
      await checkKnowledge(company?.id, async () => {
        // Existing code for sending message
        const message = await generateAIResponse('', MessageType.WASH_REMINDER, {
          clientId: instance.client_id,
          clientName: instance.client?.name || '',
          companyId: company?.id || '',
          companyKnowledge: {}, // Will be populated by the API with the checked data
          lastMessage: null,
          messageHistory: [],
          timeOfDay: new Date().getHours() < 12 ? 'morning' : 
                   new Date().getHours() < 17 ? 'afternoon' : 'evening'
        });
        
        // Send the message
        await messageService.sendMessage({
          content: message,
          clientIds: [instance.client_id]
        });
        
        // Update instance data
        await supabase
          .from('generator_instances')
          .update({
            last_run: new Date().toISOString()
          })
          .eq('id', instance.id);
          
        await fetchGeneratorInstance();
      });
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    } finally {
      setShowSendDialog(false);
    }
  };

  const handleUpdateSettings = async () => {
    if (!instance) return;

    try {
      const { error } = await supabase
        .from('generator_instances')
        .update({
          frequency: `${frequency} months`,
          next_run: nextRunDate,
        })
        .eq('id', instance.id);

      if (error) throw error;

      await fetchGeneratorInstance();
    } catch (err) {
      console.error('Error updating settings:', err);
      setError('Failed to update settings');
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#8f0b0b" />
      </View>
    );
  }

  if (!instance) {
    return (
      <View style={styles.centered}>
        <Text>Generator not found</Text>
        <Button onPress={() => router.back()}>Go Back</Button>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <IconButton icon="arrow-left" onPress={() => router.back()} />
        <Text variant="headlineMedium">{instance.generator?.name}</Text>
      </View>

      <Card style={styles.clientCard}>
        <Card.Content>
          <View style={styles.clientHeader}>
            <Text variant="titleMedium">Client</Text>
            <Button
              mode="text"
              onPress={() => router.push(`/clients/${instance.client?.id}`)}
              icon="account"
            >
              {instance.client?.name}
            </Button>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.row}>
            <Text variant="titleMedium">Active</Text>
            <Switch value={instance.is_active} onValueChange={handleToggleActive} />
          </View>

          <View style={styles.settingsSection}>
            <Text variant="titleMedium" style={styles.sectionTitle}>Settings</Text>
            
            <View style={styles.setting}>
              <Text>Frequency (months)</Text>
              <TextInput
                value={frequency}
                onChangeText={setFrequency}
                keyboardType="numeric"
                style={styles.input}
                mode="outlined"
              />
            </View>

            <View style={styles.setting}>
              <Text>Next Run Date</Text>
              <TextInput
                value={nextRunDate}
                onChangeText={setNextRunDate}
                style={styles.input}
                mode="outlined"
                placeholder="YYYY-MM-DD"
              />
            </View>

            <Button 
              mode="contained"
              onPress={handleUpdateSettings}
              style={styles.updateButton}
            >
              Update Settings
            </Button>
          </View>

          <View style={styles.statsSection}>
            <Text variant="titleMedium" style={styles.sectionTitle}>Stats</Text>
            <Text>Last Run: {instance.last_run ? new Date(instance.last_run).toLocaleDateString() : 'Never'}</Text>
            <Text>Next Scheduled: {instance.next_run ? new Date(instance.next_run).toLocaleDateString() : 'Not scheduled'}</Text>
          </View>

          <Button
            mode="contained"
            onPress={handleSendNow}
            style={styles.sendButton}
          >
            Send Now
          </Button>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title="Message History" />
        <Card.Content>
          {instance.messages?.map((message) => (
            <View key={message.id} style={styles.messageItem}>
              <Text style={styles.messageDate}>
                {new Date(message.created_at).toLocaleDateString()}
              </Text>
              <Text style={styles.messageContent}>{message.content}</Text>
              <Text style={styles.messageStatus}>{message.status}</Text>
            </View>
          ))}
        </Card.Content>
      </Card>

      <Portal>
        <Dialog visible={showSendDialog} dismissable={false}>
          <Dialog.Title>Sending Message</Dialog.Title>
          <Dialog.Content>
            <ActivityIndicator animating={true} color="#8f0b0b" />
          </Dialog.Content>
        </Dialog>
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'white',
  },
  card: {
    margin: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  settingsSection: {
    marginVertical: 16,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  setting: {
    marginBottom: 12,
  },
  input: {
    marginTop: 4,
  },
  updateButton: {
    marginTop: 8,
  },
  statsSection: {
    marginVertical: 16,
  },
  sendButton: {
    marginTop: 16,
    backgroundColor: '#8f0b0b',
  },
  messageItem: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
  },
  messageDate: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  messageContent: {
    marginBottom: 4,
  },
  messageStatus: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  clientCard: {
    margin: 16,
  },
  clientHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
}); 