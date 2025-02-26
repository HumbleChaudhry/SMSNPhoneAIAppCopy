import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { 
  Text, 
  TextInput, 
  Button, 
  IconButton,
  Card,
  Switch,
  ActivityIndicator,
  Snackbar,
} from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { supabase } from '../../../../../../lib/supabase';

interface Generator {
  id: string;
  name: string;
  prompt: string;
  settings: any;
}

export default function ConfigureGeneratorScreen() {
  const { id: clientId, generatorId } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [generator, setGenerator] = useState<Generator | null>(null);
  const [config, setConfig] = useState({
    frequency: '1 mon',
    is_active: true,
    settings: {}
  });
  const [showSnackbar, setShowSnackbar] = useState(false);

  useEffect(() => {
    fetchGenerator();
  }, []);

  const fetchGenerator = async () => {
    try {
      const { data, error } = await supabase
        .from('generators')
        .select('*')
        .eq('id', generatorId)
        .single();

      if (error) throw error;
      setGenerator(data);
      setConfig(prev => ({
        ...prev,
        settings: data.settings || {}
      }));
    } catch (err) {
      console.error('Error fetching generator:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      // First get the client's company_id
      const { data: client, error: clientError } = await supabase
        .from('clients')
        .select('company_id')
        .eq('id', clientId)
        .single();

      if (clientError) throw clientError;
      if (!client?.company_id) throw new Error('Client has no company ID');

      // Then create the generator instance with company_id
      const { error } = await supabase
        .from('generator_instances')
        .insert({
          generator_id: generatorId,
          client_id: clientId,
          company_id: client.company_id,
          frequency: config.frequency,
          is_active: config.is_active,
          settings: config.settings
        });

      if (error) throw error;
      
      // Show success notification
      setShowSnackbar(true);
      
      // Wait a bit before navigating back
      setTimeout(() => {
        router.push(`/clients/${clientId}/generators`);
      }, 1500);

    } catch (err) {
      console.error('Error creating instance:', err);
      Alert.alert('Error', 'Failed to add generator. Please try again.');
    }
  };

  if (loading || !generator) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#ff0000" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton icon="arrow-left" onPress={() => router.back()} />
        <Text variant="headlineMedium">Configure Generator</Text>
      </View>

      <ScrollView style={styles.content}>
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleLarge">{generator.name}</Text>
            <Text style={styles.prompt}>{generator.prompt}</Text>
          </Card.Content>
        </Card>

        <View style={styles.form}>
          <TextInput
            label="Frequency"
            value={config.frequency}
            onChangeText={value => setConfig(prev => ({ ...prev, frequency: value }))}
            style={styles.input}
          />

          <View style={styles.switchRow}>
            <Text>Active</Text>
            <Switch
              value={config.is_active}
              onValueChange={value => setConfig(prev => ({ ...prev, is_active: value }))}
            />
          </View>

          <Button 
            mode="contained"
            onPress={handleSave}
            style={styles.button}
          >
            Add Generator
          </Button>
        </View>
      </ScrollView>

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
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  content: {
    flex: 1,
  },
  card: {
    margin: 16,
  },
  prompt: {
    marginTop: 8,
    color: '#666',
  },
  form: {
    padding: 16,
  },
  input: {
    marginBottom: 16,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  button: {
    marginTop: 16,
    backgroundColor: '#ff0000',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  snackbar: {
    backgroundColor: '#4CAF50', // Success green
  },
}); 