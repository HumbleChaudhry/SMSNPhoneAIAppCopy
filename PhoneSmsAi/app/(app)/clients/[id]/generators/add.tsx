import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Card, ActivityIndicator, IconButton } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { supabase } from '../../../../../lib/supabase';

interface GeneratorType {
  id: string;
  name: string;
  prompt: string;
  settings: any;
  is_active: boolean;
}

export default function AddGeneratorScreen() {
  const { id: clientId } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [availableGenerators, setAvailableGenerators] = useState<GeneratorType[]>([]);

  useEffect(() => {
    fetchAvailableGenerators();
  }, []);

  const fetchAvailableGenerators = async () => {
    try {
      // Get all generators that aren't associated with this client
      const { data: existingInstanceIds } = await supabase
        .from('generator_instances')
        .select('generator_id')
        .eq('client_id', clientId);

      const existingIds = (existingInstanceIds || []).map(i => i.generator_id);

      // If no existing instances, get all generators
      if (existingIds.length === 0) {
        const { data, error } = await supabase
          .from('generators')
          .select(`
            id,
            name,
            prompt,
            settings,
            is_active
          `);
        if (error) throw error;
        setAvailableGenerators(data as GeneratorType[] || []);
        return;
      }

      // Otherwise, get generators not in existingIds
      const { data, error } = await supabase
        .from('generators')
        .select(`
          id,
          name,
          prompt,
          settings,
          is_active
        `)
        .not('id', 'in', `(${existingIds.join(',')})`);

      if (error) throw error;
      setAvailableGenerators(data as GeneratorType[] || []);
    } catch (err) {
      console.error('Error fetching available generators:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton icon="arrow-left" onPress={() => router.back()} />
        <Text variant="headlineMedium">Add Generator</Text>
      </View>

      <ScrollView style={styles.list}>
        {availableGenerators.map(generator => (
          <Card
            key={generator.id}
            style={styles.card}
            onPress={() => router.push(`/clients/${clientId}/generators/configure/${generator.id}`)}
          >
            <Card.Content>
              <Text variant="titleLarge">{generator.name}</Text>
              <Text variant="bodyMedium" style={styles.description}>
                {generator.prompt}
              </Text>
            </Card.Content>
          </Card>
        ))}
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
    padding: 16,
  },
  list: {
    flex: 1,
  },
  card: {
    margin: 16,
  },
  description: {
    marginTop: 8,
    color: '#666',
  },
}); 