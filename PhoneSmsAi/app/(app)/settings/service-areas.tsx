import React, { useState, useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput, Button, IconButton, Portal, Dialog, Chip } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useSettingsStore, ServiceArea } from '../../../src/stores/SettingsStore';
import { supabase } from '../../../lib/supabase';

export default function ServiceAreasScreen() {
  const router = useRouter();
  const { settings, loading: settingsLoading, addServiceArea, updateServiceArea, deleteServiceArea } = useSettingsStore();
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newAreaName, setNewAreaName] = useState('');
  const [newAreaZipcode, setNewAreaZipcode] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    const loadAreas = async () => {
      try {
        if (!settings) {
          await useSettingsStore.getState().fetchSettings();
        }
        
        const storeSettings = useSettingsStore.getState().settings;
        if (storeSettings?.service_areas) {
          setAreas(storeSettings.service_areas);
        }
      } catch (err) {
        console.error('Error loading service areas:', err);
        setError('Failed to load service areas');
      } finally {
        setLoading(false);
      }
    };
    
    loadAreas();
  }, []);

  const handleAddArea = async () => {
    if (!newAreaName || !newAreaZipcode) {
      setError('Name and zipcode are required');
      return;
    }
    
    try {
      await addServiceArea({
        name: newAreaName,
        zipcode: newAreaZipcode,
        is_active: true
      });
      
      const updatedSettings = useSettingsStore.getState().settings;
      if (updatedSettings?.service_areas) {
        setAreas(updatedSettings.service_areas);
      }
      
      setNewAreaName('');
      setNewAreaZipcode('');
      setShowAddForm(false);
    } catch (err) {
      console.error('Error adding service area:', err);
      setError('Failed to add service area');
    }
  };

  const removeArea = (index: number) => {
    setAreas(prev => prev.filter((_, i) => i !== index));
  };

  const updateAreaNotes = (index: number, notes: string) => {
    setAreas(prev => prev.map((area, i) => 
      i === index ? { ...area, notes } : area
    ));
  };

  const updateAreaRadius = (index: number, radius: string) => {
    setAreas(prev => prev.map((area, i) => 
      i === index ? { ...area, radius: parseInt(radius) || undefined } : area
    ));
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left" 
          onPress={() => router.back()}
          iconColor="#ff0000"
        />
        <Text variant="headlineMedium">Service Areas</Text>
      </View>

      <View style={styles.content}>
        <Text variant="titleMedium" style={styles.sectionTitle}>
          Add Service Area
        </Text>
        <View style={styles.addArea}>
          <TextInput
            mode="outlined"
            value={newAreaName}
            onChangeText={setNewAreaName}
            placeholder="Enter area name..."
            style={styles.areaInput}
          />
          <TextInput
            mode="outlined"
            value={newAreaZipcode}
            onChangeText={setNewAreaZipcode}
            placeholder="Enter zipcode..."
            style={styles.areaInput}
          />
          <Button 
            mode="contained" 
            onPress={handleAddArea}
            style={styles.addButton}
            disabled={!newAreaName.trim() || !newAreaZipcode.trim()}
          >
            Add
          </Button>
        </View>

        <Text variant="titleMedium" style={styles.sectionTitle}>
          Current Service Areas
        </Text>
        {areas.map((area, index) => (
          <View key={index} style={styles.areaCard}>
            <View style={styles.areaHeader}>
              <Text variant="titleMedium">{area.name}</Text>
              <IconButton 
                icon="close" 
                size={20}
                onPress={() => removeArea(index)}
                iconColor="#ff0000"
              />
            </View>
            <View style={styles.areaDetails}>
              <TextInput
                mode="outlined"
                label="Service Radius (km)"
                value={area.radius?.toString() || ''}
                onChangeText={(text) => updateAreaRadius(index, text)}
                keyboardType="numeric"
                style={styles.radiusInput}
              />
              <TextInput
                mode="outlined"
                label="Notes"
                value={area.notes || ''}
                onChangeText={(text) => updateAreaNotes(index, text)}
                multiline
                numberOfLines={2}
                style={styles.notesInput}
              />
            </View>
          </View>
        ))}

        <Button
          mode="contained"
          onPress={handleAddArea}
          style={styles.saveButton}
          loading={loading}
          disabled={loading}
        >
          Save Service Areas
        </Button>
      </View>

      <Portal>
        <Dialog visible={showAddForm} onDismiss={() => setShowAddForm(false)}>
          <Dialog.Title>Add Service Area</Dialog.Title>
          <Dialog.Content>
            {error && <Text style={styles.error}>{error}</Text>}
            <TextInput
              mode="outlined"
              value={newAreaName}
              onChangeText={setNewAreaName}
              placeholder="Enter area name..."
              style={styles.areaInput}
            />
            <TextInput
              mode="outlined"
              value={newAreaZipcode}
              onChangeText={setNewAreaZipcode}
              placeholder="Enter zipcode..."
              style={styles.areaInput}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowAddForm(false)}>Cancel</Button>
            <Button onPress={handleAddArea} disabled={!newAreaName.trim() || !newAreaZipcode.trim()}>Add</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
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
    backgroundColor: '#fff',
    elevation: 2,
  },
  content: {
    padding: 16,
  },
  sectionTitle: {
    marginTop: 16,
    marginBottom: 8,
    color: '#ff0000',
  },
  addArea: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  areaInput: {
    flex: 1,
    marginRight: 8,
  },
  addButton: {
    backgroundColor: '#ff0000',
    justifyContent: 'center',
  },
  areaCard: {
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  areaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  areaDetails: {
    gap: 8,
  },
  radiusInput: {
    marginBottom: 8,
  },
  notesInput: {
    marginBottom: 8,
  },
  saveButton: {
    marginTop: 24,
    backgroundColor: '#ff0000',
  },
  error: {
    color: '#ff0000',
    marginBottom: 16,
  },
}); 