import React, { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import {
  Text,
  Card,
  Button,
  ActivityIndicator,
  IconButton,
  Switch,
  FAB,
  Portal,
  Dialog,
  Snackbar,
} from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { supabase } from '../../../../../lib/supabase';

interface GeneratorInstance {
  id: string;
  generator_id: string;
  client_id: string;
  is_active: boolean;
  last_run?: Date;
  frequency: string;
  generator: {
    id: string;
    name: string;
    type: string;
  };
}

export default function ClientGeneratorsScreen() {
  const { id: clientId, success } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [instances, setInstances] = useState<GeneratorInstance[]>([]);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [generatorToDelete, setGeneratorToDelete] = useState<string | null>(null);
  const [showSnackbar, setShowSnackbar] = useState(false);

  // Show snackbar if success param exists
  useEffect(() => {
    if (success === 'true') {
      setShowSnackbar(true);
    }
  }, [success]);

  useEffect(() => {
    fetchGeneratorInstances();

    // Subscribe to changes
    const subscription = supabase
      .channel('generator_instances_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'generator_instances',
          filter: `client_id=eq.${clientId}`,
        },
        (payload) => {
          console.log('Change received!', payload);
          fetchGeneratorInstances();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [clientId]);

  const fetchGeneratorInstances = async () => {
    try {
      const { data, error } = await supabase
        .from('generator_instances')
        .select(`
          *,
          generator:generators (
            id,
            name,
            type
          )
        `)
        .eq('client_id', clientId);

      if (error) throw error;
      setInstances(data || []);
    } catch (err) {
      console.error('Error fetching generator instances:', err);
      setError('Failed to load generators');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (instanceId: string, currentState: boolean) => {
    try {
      const { error } = await supabase
        .from('generator_instances')
        .update({ is_active: !currentState })
        .eq('id', instanceId);

      if (error) throw error;

      setInstances(prev =>
        prev.map(instance =>
          instance.id === instanceId
            ? { ...instance, is_active: !currentState }
            : instance
        )
      );
    } catch (err) {
      console.error('Error toggling generator:', err);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const { data, error } = await supabase
        .from('generator_instances')
        .select(`
          id,
          generator_id,
          client_id,
          is_active,
          settings,
          frequency,
          company_id,
          generator:generators (
            id,
            name,
            prompt,
            settings
          )
        `)
        .eq('client_id', clientId)
        .returns<GeneratorInstance[]>();

      if (error) throw error;
      setInstances(data || []);
    } catch (err) {
      console.error('Error refreshing:', err);
    } finally {
      setRefreshing(false);
    }
  }, [clientId]);

  const handleDeleteInstance = async () => {
    if (!generatorToDelete) return;
    try {
      const { error } = await supabase
        .from('generator_instances')
        .delete()
        .eq('id', generatorToDelete);

      if (error) throw error;
      setInstances(prev => prev.filter(i => i.id !== generatorToDelete));
    } catch (err) {
      console.error('Error deleting instance:', err);
    } finally {
      setGeneratorToDelete(null);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#ff0000" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView 
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            colors={['#ff0000']}
            tintColor="#ff0000"
            progressViewOffset={20}
          />
        }
      >
        <View style={styles.header}>
          <IconButton icon="arrow-left" onPress={() => router.back()} />
          <Text variant="headlineMedium">Generators</Text>
        </View>

        {instances.length === 0 ? (
          <View style={styles.emptyState}>
            <Text>No generators found</Text>
          </View>
        ) : (
          instances.map((instance) => (
            <Card
              key={instance.id}
              style={styles.card}
              onPress={() => router.push(`/clients/${clientId}/generators/${instance.generator_id}`)}
            >
              <Card.Content>
                <View style={styles.cardHeader}>
                  <View>
                    <Text variant="titleLarge">{instance.generator.name}</Text>
                    <Text variant="bodyMedium" style={styles.type}>
                      {instance.generator.type}
                    </Text>
                  </View>
                  <Switch
                    value={instance.is_active}
                    onValueChange={() => handleToggleActive(instance.id, instance.is_active)}
                    color="#ff0000"
                  />
                </View>

                <View style={styles.details}>
                  <Text variant="bodySmall">
                    Last run: {instance.last_run ? new Date(instance.last_run).toLocaleDateString() : 'Never'}
                  </Text>
                  <Text variant="bodySmall">Frequency: {instance.frequency}</Text>
                </View>
              </Card.Content>
            </Card>
          ))
        )}
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => router.push(`/clients/${clientId}/generators/add`)}
      />

      <Portal>
        <Dialog
          visible={!!generatorToDelete}
          onDismiss={() => setGeneratorToDelete(null)}
        >
          <Dialog.Title>Delete Generator</Dialog.Title>
          <Dialog.Content>
            <Text>Are you sure you want to remove this generator?</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setGeneratorToDelete(null)}>Cancel</Button>
            <Button onPress={handleDeleteInstance}>Delete</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar
        visible={showSnackbar}
        onDismiss={() => setShowSnackbar(false)}
        duration={1500}
        style={styles.snackbar}
        action={{
          label: 'Dismiss',
          onPress: () => setShowSnackbar(false),
        }}
      >
        Generator added successfully!
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 16,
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
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    margin: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  type: {
    color: '#666',
    marginTop: 4,
  },
  details: {
    marginTop: 16,
  },
  addButton: {
    marginTop: 16,
    backgroundColor: '#ff0000',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#ff0000',
  },
  snackbar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
}); 