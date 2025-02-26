import React, { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import {
  Text,
  Card,
  Button,
  ActivityIndicator,
  IconButton,
  Switch,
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
  const { id: clientId } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [instances, setInstances] = useState<GeneratorInstance[]>([]);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchGeneratorInstances();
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

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#ff0000" />
      </View>
    );
  }

  return (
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
          <Button
            mode="contained"
            onPress={() => router.push('/generators')}
            style={styles.addButton}
          >
            Add Generator
          </Button>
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
}); 