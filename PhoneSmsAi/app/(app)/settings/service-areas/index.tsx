import React, { useState, useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput, Button, IconButton, Portal, Dialog, Chip } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useCompanyStore } from '../../../../src/stores/CompanyStore';
import { supabase } from '../../../../lib/supabase';

interface ServiceArea {
  name: string;
  radius?: number;
  notes?: string;
}

export default function ServiceAreasScreen() {
  const router = useRouter();
  const { company, lastUpdated } = useCompanyStore();
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [newArea, setNewArea] = useState('');
  const [areas, setAreas] = useState<ServiceArea[]>([]);

  // Add effect to reload when company changes
  useEffect(() => {
    fetchServiceAreas();
  }, [company?.id, lastUpdated]);

  const fetchServiceAreas = async () => {
    if (!company?.id) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('companies')
        .select('service_areas')
        .eq('id', company.id)
        .single();
        
      if (error) throw error;
      
      if (data && data.service_areas) {
        setAreas(data.service_areas);
      } else {
        setAreas([]);
      }
    } catch (err) {
      console.error('Error fetching service areas:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('companies')
        .update({
          service_areas: areas
        })
        .eq('id', company?.id);

      if (error) throw error;
      setShowSuccess(true);
    } catch (err) {
      console.error('Error updating service areas:', err);
    } finally {
      setLoading(false);
    }
  };

  const addArea = () => {
    if (newArea.trim()) {
      setAreas(prev => [...prev, { name: newArea.trim() }]);
      setNewArea('');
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
            value={newArea}
            onChangeText={setNewArea}
            placeholder="Enter area name..."
            style={styles.areaInput}
          />
          <Button 
            mode="contained" 
            onPress={addArea}
            style={styles.addButton}
            disabled={!newArea.trim()}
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
          onPress={handleSave}
          style={styles.saveButton}
          loading={loading}
          disabled={loading}
        >
          Save Service Areas
        </Button>
      </View>

      <Portal>
        <Dialog visible={showSuccess} onDismiss={() => setShowSuccess(false)}>
          <Dialog.Title>Success</Dialog.Title>
          <Dialog.Content>
            <Text>Service areas updated successfully!</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowSuccess(false)}>OK</Button>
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
}); 