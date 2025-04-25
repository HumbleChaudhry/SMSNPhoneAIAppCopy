import React, { useState, useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput, Button, IconButton, Portal, Dialog, SegmentedButtons } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { supabase } from '../../../lib/supabase';
import { ThemedSegmentedButtons } from '@/components/ThemedSegmentedButtons';

interface DayHours {
  open: string;
  close: string;
  closed: boolean;
}

interface WeekHours {
  monday: DayHours;
  tuesday: DayHours;
  wednesday: DayHours;
  thursday: DayHours;
  friday: DayHours;
  saturday: DayHours;
  sunday: DayHours;
  [key: string]: DayHours;
}

export default function BusinessHoursScreen() {
  const router = useRouter();
  const { company, lastUpdated } = useCompanyStore();
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [hours, setHours] = useState<WeekHours>({
    monday: { open: '9:00', close: '17:00', closed: false },
    tuesday: { open: '9:00', close: '17:00', closed: false },
    wednesday: { open: '9:00', close: '17:00', closed: false },
    thursday: { open: '9:00', close: '17:00', closed: false },
    friday: { open: '9:00', close: '17:00', closed: false },
    saturday: { open: '10:00', close: '15:00', closed: false },
    sunday: { open: '10:00', close: '15:00', closed: true },
  });
  const [selectedSegment, setSelectedSegment] = useState('standard');

  // Add the effect to reload when company changes
  useEffect(() => {
    fetchBusinessHours();
  }, [company?.id, lastUpdated]);

  const fetchBusinessHours = async () => {
    if (!company?.id) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('companies')
        .select('business_hours')
        .eq('id', company.id)
        .single();
        
      if (error) throw error;
      
      if (data && data.business_hours) {
        // Create a new hours object that merges default values with database values
        const defaultHours = {
          monday: { open: '9:00', close: '17:00', closed: false },
          tuesday: { open: '9:00', close: '17:00', closed: false },
          wednesday: { open: '9:00', close: '17:00', closed: false },
          thursday: { open: '9:00', close: '17:00', closed: false },
          friday: { open: '9:00', close: '17:00', closed: false },
          saturday: { open: '10:00', close: '15:00', closed: false },
          sunday: { open: '10:00', close: '15:00', closed: true },
        };

        // Make sure all days exist and have the required properties
        const mergedHours = { ...defaultHours };
        Object.keys(defaultHours).forEach(day => {
          if (data.business_hours[day]) {
            mergedHours[day] = {
              open: data.business_hours[day].open || defaultHours[day].open,
              close: data.business_hours[day].close || defaultHours[day].close,
              closed: data.business_hours[day].closed !== undefined 
                ? data.business_hours[day].closed 
                : defaultHours[day].closed
            };
          }
        });
        
        setHours(mergedHours);
      }
    } catch (err) {
      console.error('Error fetching business hours:', err);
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
          business_hours: hours
        })
        .eq('id', company?.id);

      if (error) throw error;
      setShowSuccess(true);
    } catch (err) {
      console.error('Error updating hours:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateHours = (day: keyof WeekHours, field: keyof DayHours, value: string | boolean) => {
    setHours(prev => ({
      ...prev,
      [day]: { ...prev[day], [field]: value }
    }));
  };

  // Define the type for the keys of the 'hours' object
  type DayKey = keyof typeof hours;

  // Fix the linter errors by using the correct type
  const renderDayHours = (day: DayKey, label: string) => (
    <View style={styles.dayContainer}>
      <Text variant="titleMedium" style={styles.dayLabel}>{label}</Text>
      <ThemedSegmentedButtons
        value={hours[day].closed ? 'closed' : 'open'}
        onValueChange={(value) => updateHours(day, 'closed', value === 'closed')}
        buttons={[
          { value: 'open', label: 'Open' },
          { value: 'closed', label: 'Closed' }
        ]}
        style={styles.segment}
      />
      {!hours[day].closed && (
        <View style={styles.hoursRow}>
          <TextInput
            label="Open"
            value={hours[day].open}
            onChangeText={(text) => updateHours(day, 'open', text)}
            style={styles.timeInput}
            mode="outlined"
          />
          <Text style={styles.to}>to</Text>
          <TextInput
            label="Close"
            value={hours[day].close}
            onChangeText={(text) => updateHours(day, 'close', text)}
            style={styles.timeInput}
            mode="outlined"
          />
        </View>
      )}
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left" 
          onPress={() => router.back()}
          iconColor="#8f0b0b"
        />
        <Text variant="headlineMedium">Business Hours</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.headerContainer}>
          <Text variant="titleMedium">View Business Hours</Text>
        </View>
        <View style={styles.segmentedButtonContainer}>
          <ThemedSegmentedButtons
            value={selectedSegment}
            onValueChange={setSelectedSegment}
            buttons={[
              {
                value: 'standard',
                label: 'Standard',
              },
              {
                value: 'custom',
                label: 'Custom',
              },
            ]}
          />
        </View>
        {renderDayHours('monday', 'Monday')}
        {renderDayHours('tuesday', 'Tuesday')}
        {renderDayHours('wednesday', 'Wednesday')}
        {renderDayHours('thursday', 'Thursday')}
        {renderDayHours('friday', 'Friday')}
        {renderDayHours('saturday', 'Saturday')}
        {renderDayHours('sunday', 'Sunday')}

        <Button
          mode="contained"
          onPress={handleSave}
          style={styles.saveButton}
          loading={loading}
          disabled={loading}
        >
          Save Hours
        </Button>
      </View>

      <Portal>
        <Dialog visible={showSuccess} onDismiss={() => setShowSuccess(false)}>
          <Dialog.Title>Success</Dialog.Title>
          <Dialog.Content>
            <Text>Business hours updated successfully!</Text>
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
  dayContainer: {
    marginBottom: 24,
  },
  dayLabel: {
    marginBottom: 8,
    color: '#8f0b0b',
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  timeInput: {
    flex: 1,
  },
  to: {
    marginHorizontal: 8,
  },
  segment: {
    marginBottom: 8,
  },
  saveButton: {
    marginTop: 24,
    backgroundColor: '#8f0b0b',
  },
  headerContainer: {
    marginBottom: 24,
  },
  segmentedButtonContainer: {
    marginBottom: 24,
  },
}); 