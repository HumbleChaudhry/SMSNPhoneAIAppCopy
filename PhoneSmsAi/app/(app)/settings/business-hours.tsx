import React, { useState, useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput, Button, IconButton, Portal, Dialog, SegmentedButtons } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useSettingsStore } from '../../../src/stores/SettingsStore';
import { BusinessHours } from '../../../src/stores/SettingsStore';

interface DayHours {
  open: string;
  close: string;
  closed: boolean;
}

interface WeekHours {
  [key: string]: DayHours;
}

export default function BusinessHoursScreen() {
  const router = useRouter();
  const { settings, loading: settingsLoading, updateBusinessHours } = useSettingsStore();
  const [hours, setHours] = useState<BusinessHours | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadHours = async () => {
      try {
        if (!settings) {
          await useSettingsStore.getState().fetchSettings();
        }
        
        const storeSettings = useSettingsStore.getState().settings;
        if (storeSettings?.business_hours) {
          setHours(storeSettings.business_hours);
        }
      } catch (err) {
        console.error('Error loading hours:', err);
        setError('Failed to load business hours');
      } finally {
        setLoading(false);
      }
    };
    
    loadHours();
  }, []);

  const handleSave = async () => {
    if (!hours) return;
    
    setSaving(true);
    setError('');
    
    try {
      await updateBusinessHours(hours);
      router.back();
    } catch (err) {
      console.error('Error saving hours:', err);
      setError('Failed to save business hours');
    } finally {
      setSaving(false);
    }
  };

  const updateHours = (day: string, field: keyof DayHours, value: string | boolean) => {
    setHours(prev => ({
      ...prev,
      [day]: { ...prev[day], [field]: value }
    }));
  };

  const renderDayHours = (day: string, label: string) => (
    <View style={styles.dayContainer}>
      <Text variant="titleMedium" style={styles.dayLabel}>{label}</Text>
      <SegmentedButtons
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
          iconColor="#ff0000"
        />
        <Text variant="headlineMedium">Business Hours</Text>
      </View>

      <View style={styles.content}>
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
          loading={saving}
          disabled={saving}
        >
          Save Hours
        </Button>
      </View>

      {error && <Text style={styles.error}>{error}</Text>}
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
    color: '#ff0000',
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
    backgroundColor: '#ff0000',
  },
  error: {
    color: 'red',
    marginTop: 16,
    textAlign: 'center',
  },
}); 