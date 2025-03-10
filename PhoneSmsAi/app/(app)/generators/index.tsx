import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Text, Button, Card, Chip, Switch, useTheme, ActivityIndicator } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useGeneratorStore } from '../../../src/stores/GeneratorStore';
import { supabase } from '../../../lib/supabase';

export default function GeneratorsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [error, setError] = useState('');
  const { generators, loading, fetchGenerators, toggleGeneratorActive } = useGeneratorStore();

  useEffect(() => {
    // Load generators from our store instead of directly from supabase
    fetchGenerators().catch(err => {
      console.error('Error fetching generators:', err);
      setError('Failed to load generators');
    });
  }, []);

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    try {
      await toggleGeneratorActive(id, !currentStatus);
    } catch (err) {
      console.error('Error toggling generator status:', err);
      setError('Failed to update generator status');
    }
  };

  const renderGenerator = ({ item }) => (
    <Card style={styles.card} mode="outlined">
      <Card.Title 
        title={item.name} 
        subtitle={`${item.generator_instances?.length || 0} clients`} 
        right={(props) => (
          <Switch
            value={item.is_active}
            onValueChange={() => handleToggleActive(item.id, item.is_active)}
            color={theme.colors.primary}
          />
        )}
      />
      <Card.Content>
        <Text variant="bodyMedium" numberOfLines={2} style={styles.prompt}>
          {item.prompt}
        </Text>
        
        <View style={styles.chipContainer}>
          {item.settings?.frequency && (
            <Chip style={styles.chip} icon="calendar-clock">
              {item.settings.frequency}
            </Chip>
          )}
        </View>
      </Card.Content>
      <Card.Actions>
        <Button onPress={() => router.push(`/generators/${item.id}`)}>Edit</Button>
        <Button 
          mode="contained" 
          onPress={() => router.push(`/clients/select?generatorId=${item.id}`)}
        >
          Add Clients
        </Button>
      </Card.Actions>
    </Card>
  );

  if (loading && generators.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text>Loading generators...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      
      <FlatList
        data={generators}
        renderItem={renderGenerator}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Text>No generators found</Text>
            <Button 
              mode="contained" 
              onPress={() => router.push('/generators/new')}
              style={styles.createButton}
            >
              Create First Generator
            </Button>
          </View>
        )}
      />
      
      <Button 
        mode="contained" 
        icon="plus" 
        onPress={() => router.push('/generators/new')}
        style={styles.fab}
      >
        New Generator
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  list: {
    paddingTop: 10,
  },
  card: {
    margin: 16,
    borderRadius: 8,
  },
  prompt: {
    marginBottom: 8,
  },
  chipContainer: {
    marginTop: 8,
  },
  chip: {
    marginRight: 8,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  createButton: {
    marginTop: 16,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#ff0000',
  },
  error: {
    color: 'red',
    margin: 16,
  },
});
