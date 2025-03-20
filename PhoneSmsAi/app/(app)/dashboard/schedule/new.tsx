import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, Alert, Pressable, FlatList } from 'react-native';
import { Text, TextInput, Button, Appbar, Divider, Switch, HelperText, Portal, Modal, Searchbar, List, useTheme, IconButton } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../../../../lib/supabase';
import { router, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format, addMinutes, isPast, isBefore, addDays, addWeeks, addMonths } from 'date-fns';
import { useCompanyStore } from '../../../../src/stores/CompanyStore';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Client {
  id: string;
  name: string;
  phone: string;
}

interface MeetingType {
  id: string;
  name: string;
  duration: number;
  color: string;
  description?: string;
}

export default function NewMeetingScreen() {
  const theme = useTheme();
  const { company } = useCompanyStore();
  const params = useLocalSearchParams();
  const meetingId = params.id as string | undefined;
  const isEditing = !!meetingId;

  // Form state
  const [title, setTitle] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedMeetingType, setSelectedMeetingType] = useState<MeetingType | null>(null);
  const [date, setDate] = useState(new Date());
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(() => {
    // Default end time is 1 hour after start time
    const end = new Date();
    end.setHours(end.getHours() + 1);
    return end;
  });
  const [duration, setDuration] = useState(60);
  const [location, setLocation] = useState('');
  const [isAllDay, setIsAllDay] = useState(false);
  const [status, setStatus] = useState('scheduled');
  const [notes, setNotes] = useState('');
  const [isVirtual, setIsVirtual] = useState(false);
  const [hasDataChanged, setHasDataChanged] = useState(false);

  // UI state
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [clientModalVisible, setClientModalVisible] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const [clients, setClients] = useState<Client[]>([]);
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  // Define isPastAppointment state
  const [isPastAppointment, setIsPastAppointment] = useState(false);

  // Simplify recurring options
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringModalVisible, setRecurringModalVisible] = useState(false);
  const [recurringType, setRecurringType] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('weekly');
  const [recurringInterval, setRecurringInterval] = useState(1); // Every X days/weeks/months/years
  
  // Notification settings
  const [sendReminders, setSendReminders] = useState(true);
  const [reminderModalVisible, setReminderModalVisible] = useState(false);
  const [reminderTiming, setReminderTiming] = useState<'10min' | '1hr' | '1day'>('1hr');

  // Add this after clients state
  const [meetingTypes, setMeetingTypes] = useState<MeetingType[]>([]);
  const [filteredMeetingTypes, setFilteredMeetingTypes] = useState<MeetingType[]>([]);
  const [meetingTypeSearch, setMeetingTypeSearch] = useState('');
  const [meetingTypeModalVisible, setMeetingTypeModalVisible] = useState(false);

  // Add new state variables for creating a service type
  const [newServiceModalVisible, setNewServiceModalVisible] = useState(false);
  const [newServiceName, setNewServiceName] = useState('');
  const [newServiceDuration, setNewServiceDuration] = useState('60');
  const [newServiceColor, setNewServiceColor] = useState('#8F0B0B');
  const [newServiceDescription, setNewServiceDescription] = useState('');
  const [colorPickerVisible, setColorPickerVisible] = useState(false);

  // Add predefined colors for easy selection
  const predefinedColors = [
    '#8F0B0B', // Red
    '#218380', // Teal
    '#4A6D8C', // Blue
    '#8F6593', // Purple
    '#FF6B35', // Orange
    '#3A6B35', // Green
    '#2E294E', // Navy
    '#1B1B1E', // Black
  ];

  // Add a function to create a new service type
  const createNewServiceType = async () => {
    if (!company?.id) {
      Alert.alert('Error', 'No company information found');
      return;
    }
    
    if (!newServiceName.trim()) {
      Alert.alert('Error', 'Service name is required');
      return;
    }
    
    const duration = parseInt(newServiceDuration);
    if (isNaN(duration) || duration <= 0) {
      Alert.alert('Error', 'Duration must be a positive number');
      return;
    }
    
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('meeting_types')
        .insert([{
          company_id: company.id,
          name: newServiceName.trim(),
          duration: duration,
          color: newServiceColor,
          description: newServiceDescription.trim(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }])
        .select();
        
      if (error) throw error;
      
      if (data && data.length > 0) {
        // Add the new service type to the list
        const newServiceType = data[0] as MeetingType;
        setMeetingTypes([...meetingTypes, newServiceType]);
        setFilteredMeetingTypes([...meetingTypes, newServiceType]);
        
        // Select the new service type
        setSelectedMeetingType(newServiceType);
        
        // Reset form
        setNewServiceName('');
        setNewServiceDuration('60');
        setNewServiceColor('#8F0B0B');
        setNewServiceDescription('');
        
        // Close modal
        setNewServiceModalVisible(false);
        setMeetingTypeModalVisible(false);
        
        Alert.alert('Success', 'New service type created');
      }
    } catch (error) {
      console.error('Error creating service type:', error);
      Alert.alert('Error', 'Failed to create service type');
    } finally {
      setLoading(false);
    }
  };

  // Add useEffect for real-time updates
  useEffect(() => {
    // This effect runs when component unmounts and hasDataChanged is true
    return () => {
      if (hasDataChanged) {
        // Store a flag in AsyncStorage to indicate data changed
        const storeDataChangedFlag = async () => {
          try {
            await AsyncStorage.setItem('MEETINGS_DATA_CHANGED', 'true');
          } catch (error) {
            console.error('Error storing data changed flag:', error);
          }
        };
        
        storeDataChangedFlag();
      }
    };
  }, [hasDataChanged]);

  // Validation functions
  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};
    
    if (!title.trim()) {
      newErrors.title = 'Title is required';
    }
    
    if (!selectedClient) {
      newErrors.client = 'Client is required';
    }
    
    if (!location.trim()) {
      newErrors.location = 'Location is required';
    }
    
    // Check if appointment date/time is in the past
    const meetingDateTime = getMeetingDateTime();
    if (!isEditing && isBefore(meetingDateTime, new Date())) {
      newErrors.datetime = 'Appointments cannot be scheduled in the past';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Fetch clients
  const fetchClients = useCallback(async () => {
    if (!company?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('clients')
        .select('id, name, phone')
        .eq('company_id', company.id)
        .order('name', { ascending: true });
        
      if (error) throw error;
      setClients(data || []);
      setFilteredClients(data || []);
    } catch (error) {
      console.error('Error fetching clients:', error);
      Alert.alert('Error', 'Failed to load clients');
    }
  }, [company?.id]);

  // Fetch meeting types
  const fetchMeetingTypes = useCallback(async () => {
    if (!company?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('meeting_types')
        .select('id, name, duration, color, description')
        .eq('company_id', company.id)
        .order('name', { ascending: true });
        
      if (error) throw error;
      setMeetingTypes(data || []);
      setFilteredMeetingTypes(data || []);
    } catch (error) {
      console.error('Error fetching meeting types:', error);
      Alert.alert('Error', 'Failed to load meeting types');
    }
  }, [company?.id]);

  // Fetch meeting details if editing
  const fetchMeetingDetails = useCallback(async () => {
    if (!meetingId || !company?.id) return;
    
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('meetings')
        .select(`
          *,
          clients:client_id(id, name, phone),
          meeting_types:meeting_type_id(id, name, duration, color, description)
        `)
        .eq('id', meetingId)
        .eq('company_id', company.id)
        .single();
        
      if (error) throw error;
      
      if (data) {
        setTitle(data.title || '');
        setSelectedClient(data.clients as Client);
        setSelectedMeetingType(data.meeting_types as MeetingType);
        
        const meetingTime = new Date(data.meeting_time);
        setDate(meetingTime);
        setStartTime(meetingTime);
        
        // Calculate end time based on start time and duration
        const calculatedEndTime = new Date(meetingTime);
        calculatedEndTime.setMinutes(calculatedEndTime.getMinutes() + (data.duration || 60));
        setEndTime(calculatedEndTime);
        
        setDuration(data.duration || 60);
        setLocation(data.location || '');
        setStatus(data.status || 'scheduled');
        setNotes(data.notes || '');
        
        // Check if this is a past appointment
        const isPast = isBefore(meetingTime, new Date());
        setIsPastAppointment(isPast);
        
        // If it's a past appointment and status is still scheduled, update to completed
        if (isPast && data.status === 'scheduled') {
          setStatus('completed');
        }
        
        // Check all day
        setIsAllDay(data.is_all_day || false);
        
        // Check recurring pattern directly from the meetings table
        if (data.recurrence_type) {
          setIsRecurring(true);
          setRecurringType(data.recurrence_type);
          setRecurringInterval(data.recurrence_interval || 1);
        }

        // Set reminder time if available
        if (data.reminder_time) {
          setSendReminders(true);
          setReminderTiming(data.reminder_time);
        } else {
          setSendReminders(false);
        }

        // Set virtual meeting status
        setIsVirtual(data.is_virtual || false);
      }
    } catch (error) {
      console.error('Error fetching meeting details:', error);
      Alert.alert('Error', 'Failed to load meeting details');
    } finally {
      setLoading(false);
    }
  }, [meetingId, company?.id]);

  // Initial data load
  useEffect(() => {
    fetchClients();
    fetchMeetingTypes();
    if (isEditing) {
      fetchMeetingDetails();
    }
  }, [fetchClients, fetchMeetingTypes, fetchMeetingDetails, isEditing]);

  // Filter clients when search changes
  useEffect(() => {
    if (clientSearch.trim() === '') {
      setFilteredClients(clients);
    } else {
      const filtered = clients.filter(client => 
        client.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
        client.phone.includes(clientSearch)
      );
      setFilteredClients(filtered);
    }
  }, [clientSearch, clients]);

  // Add this useEffect for filtering meeting types
  useEffect(() => {
    if (meetingTypeSearch.trim() === '') {
      setFilteredMeetingTypes(meetingTypes);
    } else {
      const filtered = meetingTypes.filter(type => 
        type.name.toLowerCase().includes(meetingTypeSearch.toLowerCase())
      );
      setFilteredMeetingTypes(filtered);
    }
  }, [meetingTypeSearch, meetingTypes]);

  // Helper function to update duration based on start and end times
  const updateDurationFromTimes = (start: Date, end: Date) => {
    const startMs = start.getTime();
    const endMs = end.getTime();
    
    // If end time is before start time, assume it's next day
    let durationMs = endMs - startMs;
    if (durationMs < 0) {
      durationMs += 24 * 60 * 60 * 1000; // Add 24 hours
    }
    
    const newDuration = Math.round(durationMs / (60 * 1000)); // Convert ms to minutes
    setDuration(newDuration);
  };

  // Combine date and time
  const getMeetingDateTime = () => {
    const combined = new Date(date);
    if (!isAllDay) {
      combined.setHours(startTime.getHours());
      combined.setMinutes(startTime.getMinutes());
    } else {
      combined.setHours(0);
      combined.setMinutes(0);
    }
    return combined;
  };

  // Helper text for date/time errors
  const dateTimeErrorText = useMemo(() => {
    if (errors.datetime) {
      return errors.datetime;
    }
    if (!isEditing && isPast(getMeetingDateTime())) {
      return 'Warning: This date is in the past';
    }
    return '';
  }, [errors.datetime, getMeetingDateTime, isEditing]);

  // Check if we should disable editing based on appointment time
  const isEditingDisabled = useMemo(() => {
    return isPastAppointment && status !== 'scheduled';
  }, [isPastAppointment, status]);

  // Get recurring text
  const getRecurringText = () => {
    if (!isRecurring) return "Don't repeat";
    
    const interval = recurringInterval > 1 ? `Every ${recurringInterval} ` : 'Every ';
    
    switch(recurringType) {
      case 'daily':
        return `${interval}${recurringInterval > 1 ? 'days' : 'day'}`;
      case 'weekly':
        return `${interval}${recurringInterval > 1 ? 'weeks' : 'week'}`;
      case 'monthly':
        return `${interval}${recurringInterval > 1 ? 'months' : 'month'}`;
      case 'yearly':
        return `${interval}${recurringInterval > 1 ? 'years' : 'year'}`;
      default:
        return "Don't repeat";
    }
  };

  // Get reminder text
  const getReminderText = () => {
    if (!sendReminders) return 'No reminder';
    
    switch(reminderTiming) {
      case '10min':
        return '10 mins before';
      case '1hr':
        return '1 hour before';
      case '1day':
        return '1 day before';
      default:
        return '10 mins before';
    }
  };
  
  // Handle save meeting
  const handleSaveMeeting = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fix the errors in the form');
      return;
    }
    
    if (!company?.id || !selectedClient) {
      Alert.alert('Error', 'Missing required data');
      return;
    }
    
    try {
      setLoading(true);
      
      const meetingTime = getMeetingDateTime();
      
      // If it's an edit of a past appointment, only allow status and notes changes
      if (isEditing && isPastAppointment) {
        // Only update status and notes for past appointments
        const updateData = {
          status,
          notes,
          updated_at: new Date().toISOString(),
        };
        
        const result = await supabase
          .from('meetings')
          .update(updateData)
          .eq('id', meetingId);
          
        if (result.error) throw result.error;
      } else {
        // Basic meeting data
        const baseMeetingData = {
          company_id: company.id,
          client_id: selectedClient.id,
          meeting_type_id: selectedMeetingType?.id || null,
          title,
          meeting_time: meetingTime.toISOString(),
          duration: isAllDay ? 1440 : duration, // All day = 24 hours (1440 minutes)
          location,
          is_all_day: isAllDay,
          status,
          notes,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          // Add direct recurring fields
          recurrence_type: isRecurring ? recurringType : null,
          recurrence_interval: isRecurring ? recurringInterval : null,
          // Add reminder time
          reminder_time: sendReminders ? reminderTiming : null,
          is_virtual: isVirtual,
        };

        if (isEditing) {
          // Update existing meeting
          const result = await supabase
            .from('meetings')
            .update({
              ...baseMeetingData,
              updated_at: new Date().toISOString(),
            })
            .eq('id', meetingId);
            
          if (result.error) throw result.error;
        } else {
          // Create new meeting
          const { data: newMeeting, error: meetingError } = await supabase
            .from('meetings')
            .insert([baseMeetingData])
            .select();
            
          if (meetingError) throw meetingError;
        }
      }
      
      // Mark data as changed and immediately notify
      setHasDataChanged(true);
      // Immediately set the flag in AsyncStorage
      await AsyncStorage.setItem('MEETINGS_DATA_CHANGED', 'true');
      
      Alert.alert(
        isEditing ? 'Meeting Updated' : 'Meeting Created',
        isEditing ? 'Meeting has been updated successfully' : 'Meeting has been created successfully',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error) {
      console.error('Error saving meeting:', error);
      Alert.alert('Error', `Failed to ${isEditing ? 'update' : 'create'} meeting`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title={isEditing ? (isPastAppointment ? "View Past Appointment" : "Edit Appointment") : "New Appointment"} />
        {isEditing ? (
          <Appbar.Action 
            icon="delete" 
            onPress={() => {
              Alert.alert(
                'Delete Meeting',
                'Are you sure you want to delete this meeting?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { 
                    text: 'Delete', 
                    style: 'destructive',
                    onPress: async () => {
                      try {
                        const { error } = await supabase
                          .from('meetings')
                          .delete()
                          .eq('id', meetingId);
                        
                        if (error) throw error;
                        
                        // Mark data as changed
                        setHasDataChanged(true);
                        
                        // Immediately set the flag in AsyncStorage
                        await AsyncStorage.setItem('MEETINGS_DATA_CHANGED', 'true');
                        
                        Alert.alert('Success', 'Meeting deleted successfully', [
                          { text: 'OK', onPress: () => router.back() }
                        ]);
                      } catch (error) {
                        console.error('Error deleting meeting:', error);
                        Alert.alert('Error', 'Failed to delete meeting');
                      }
                    }
                  }
                ]
              );
            }} 
          />
        ) : (
          <Appbar.Action icon="check" onPress={handleSaveMeeting} disabled={loading} />
        )}
      </Appbar.Header>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView style={styles.scrollView}>
          {isPastAppointment && (
            <View style={styles.pastAppointmentBanner}>
              <MaterialCommunityIcons name="clock-alert-outline" size={20} color="#FFF" />
              <Text style={styles.pastAppointmentText}>
                This is a past appointment. Only status and notes can be modified.
              </Text>
            </View>
          )}
          
          <View style={styles.formContainer}>
            {/* Title */}
            <TextInput
              label="Title"
              value={title}
              onChangeText={setTitle}
              mode="outlined"
              style={styles.input}
              error={!!errors.title}
              disabled={isEditingDisabled}
            />
            {errors.title && (
              <HelperText type="error" visible={!!errors.title}>
                {errors.title}
              </HelperText>
            )}

            {/* All Day Toggle */}
            <View style={styles.rowContainer}>
              <View style={styles.rowWithIcon}>
                <MaterialCommunityIcons name="clock-outline" size={24} color="#666" />
                <Text style={styles.rowLabel}>All day</Text>
              </View>
              <Switch
                value={isAllDay}
                onValueChange={setIsAllDay}
                color="#8F0B0B"
                disabled={isEditingDisabled}
              />
            </View>
            <Divider />

            {/* Date and Time Selection */}
            {!isAllDay ? (
              <>
                <View style={styles.rowContainer}>
                  <View style={styles.dateTimeRow}>
                    <Text style={styles.dateText}>{format(date, 'EEE, MMM d')}</Text>
                    <Pressable 
                      style={({ pressed }) => [
                        styles.iconButton,
                        pressed ? { opacity: 0.7 } : {}
                      ]}
                      onPress={() => !isEditingDisabled && setShowDatePicker(true)}
                      disabled={isEditingDisabled}
                    >
                      <MaterialCommunityIcons name="calendar" size={20} color="#8F0B0B" />
                    </Pressable>
                  </View>
                </View>
                <Divider />
                
                {/* Start Time */}
                <View style={styles.rowContainer}>
                  <View style={styles.rowWithIcon}>
                    <MaterialCommunityIcons name="clock-start" size={24} color="#666" />
                    <Text style={styles.rowLabel}>Start</Text>
                  </View>
                  <Pressable 
                    style={({ pressed }) => [
                      styles.timeButton,
                      pressed ? { opacity: 0.7 } : {}
                    ]}
                    onPress={() => !isEditingDisabled && setShowStartTimePicker(true)}
                    disabled={isEditingDisabled}
                  >
                    <Text style={styles.timeText}>{format(startTime, 'h:mm a')}</Text>
                  </Pressable>
                </View>
                <Divider />
                
                {/* End Time */}
                <View style={styles.rowContainer}>
                  <View style={styles.rowWithIcon}>
                    <MaterialCommunityIcons name="clock-end" size={24} color="#666" />
                    <Text style={styles.rowLabel}>End</Text>
                  </View>
                  <Pressable 
                    style={({ pressed }) => [
                      styles.timeButton,
                      pressed ? { opacity: 0.7 } : {}
                    ]}
                    onPress={() => !isEditingDisabled && setShowEndTimePicker(true)}
                    disabled={isEditingDisabled}
                  >
                    <Text style={styles.timeText}>{format(endTime, 'h:mm a')}</Text>
                  </Pressable>
                </View>
                <Divider />
              </>
            ) : (
              <>
                <View style={styles.rowContainer}>
                  <View style={styles.dateTimeRow}>
                    <Text style={styles.dateText}>{format(date, 'EEE, MMM d')}</Text>
                    <Pressable 
                      style={({ pressed }) => [
                        styles.iconButton,
                        pressed ? { opacity: 0.7 } : {}
                      ]}
                      onPress={() => !isEditingDisabled && setShowDatePicker(true)}
                      disabled={isEditingDisabled}
                    >
                      <MaterialCommunityIcons name="calendar" size={20} color="#8F0B0B" />
                    </Pressable>
                  </View>
                </View>
                <Divider />
              </>
            )}
            
            {/* Date/Time Error */}
            {dateTimeErrorText && (
              <HelperText type="error" visible={!!dateTimeErrorText} style={styles.errorText}>
                {dateTimeErrorText}
              </HelperText>
            )}

            {/* Location */}
            <View style={styles.rowContainer}>
              <View style={styles.rowWithIcon}>
                <MaterialCommunityIcons name="map-marker-outline" size={24} color="#666" />
                <TextInput
                  placeholder="Location"
                  value={location}
                  onChangeText={setLocation}
                  mode="flat"
                  style={styles.inlineInput}
                  error={!!errors.location}
                  disabled={isEditingDisabled}
                />
              </View>
            </View>
            {errors.location && (
              <HelperText type="error" visible={!!errors.location}>
                {errors.location}
              </HelperText>
            )}
            <Divider />

            {/* Client Selection */}
            <Pressable
              style={({ pressed }) => [
                styles.rowContainer,
                pressed ? { backgroundColor: '#F8F8F8' } : {}
              ]}
              onPress={() => !isEditingDisabled && setClientModalVisible(true)}
              disabled={isEditingDisabled}
            >
              <View style={styles.rowWithIcon}>
                <MaterialCommunityIcons name="account-outline" size={24} color="#666" />
                <Text style={selectedClient ? styles.rowText : styles.placeholderText}>
                  {selectedClient ? selectedClient.name : 'Select client'}
                </Text>
              </View>
              {!isEditingDisabled && (
                <MaterialCommunityIcons name="chevron-right" size={24} color="#888" />
              )}
            </Pressable>
            {errors.client && (
              <HelperText type="error" visible={!!errors.client}>
                {errors.client}
              </HelperText>
            )}
            <Divider />

            {/* Meeting Type Selection */}
            <Pressable
              style={({ pressed }) => [
                styles.rowContainer,
                pressed ? { backgroundColor: '#F8F8F8' } : {}
              ]}
              onPress={() => !isEditingDisabled && setMeetingTypeModalVisible(true)}
              disabled={isEditingDisabled}
            >
              <View style={styles.rowWithIcon}>
                <MaterialCommunityIcons name="tag-outline" size={24} color="#666" />
                <Text style={selectedMeetingType ? styles.rowText : styles.placeholderText}>
                  {selectedMeetingType ? selectedMeetingType.name : 'Select service type'}
                </Text>
              </View>
              {!isEditingDisabled && (
                <MaterialCommunityIcons name="chevron-right" size={24} color="#888" />
              )}
            </Pressable>
            <Divider />

            {/* Virtual Meeting Toggle */}
            <View style={styles.rowContainer}>
              <View style={styles.rowWithIcon}>
                <MaterialCommunityIcons name="video-outline" size={24} color="#666" />
                <Text style={styles.rowLabel}>Virtual meeting</Text>
              </View>
              <Switch
                value={isVirtual}
                onValueChange={setIsVirtual}
                color="#8F0B0B"
                disabled={isEditingDisabled}
              />
            </View>
            <Divider />

            {/* Notification */}
            <Pressable
              style={({ pressed }) => [
                styles.rowContainer,
                pressed ? { backgroundColor: '#F8F8F8' } : {}
              ]}
              onPress={() => !isEditingDisabled && setReminderModalVisible(true)}
              disabled={isEditingDisabled}
            >
              <View style={styles.rowWithIcon}>
                <MaterialCommunityIcons name="bell-outline" size={24} color="#666" />
                <Text style={styles.rowText}>{getReminderText()}</Text>
              </View>
              {!isEditingDisabled && (
                <MaterialCommunityIcons name="chevron-right" size={24} color="#888" />
              )}
            </Pressable>
            <Divider />

            {/* Recurring */}
            <Pressable
              style={({ pressed }) => [
                styles.rowContainer,
                pressed ? { backgroundColor: '#F8F8F8' } : {}
              ]}
              onPress={() => !isEditingDisabled && setRecurringModalVisible(true)}
              disabled={isEditingDisabled}
            >
              <View style={styles.rowWithIcon}>
                <MaterialCommunityIcons name="repeat" size={24} color="#666" />
                <Text style={styles.rowText}>{getRecurringText()}</Text>
              </View>
              {!isEditingDisabled && (
                <MaterialCommunityIcons name="chevron-right" size={24} color="#888" />
              )}
            </Pressable>
            <Divider />

            {/* Notes */}
            <View style={styles.rowContainer}>
              <View style={styles.rowWithIcon}>
                <MaterialCommunityIcons name="note-outline" size={24} color="#666" />
                <TextInput
                  placeholder="Notes"
                  value={notes}
                  onChangeText={setNotes}
                  mode="flat"
                  style={styles.inlineInput}
                  multiline
                />
              </View>
            </View>
            <Divider />

            {/* Save Button - Only show on edit mode or at bottom of form */}
            {isEditing && (
              <Button
                mode="contained"
                onPress={handleSaveMeeting}
                style={styles.saveButton}
                buttonColor="#8F0B0B"
                loading={loading}
                disabled={loading}
              >
                {isEditing ? 
                  (isPastAppointment ? 'Update Status & Notes' : 'Update Appointment') : 
                  'Create Appointment'}
              </Button>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Date Picker Modal */}
      {showDatePicker && (
        <DateTimePicker
          testID="datePicker"
          value={date}
          mode="date"
          is24Hour={false}
          display="default"
          onChange={(event, selectedDate) => {
            setShowDatePicker(false);
            if (selectedDate && event.type !== 'dismissed') {
              setDate(selectedDate);
            }
          }}
        />
      )}

      {/* Start Time Picker Modal */}
      {showStartTimePicker && (
        <DateTimePicker
          testID="startTimePicker"
          value={startTime}
          mode="time"
          is24Hour={false}
          display="default"
          onChange={(event, selectedTime) => {
            setShowStartTimePicker(false);
            if (selectedTime && event.type !== 'dismissed') {
              setStartTime(selectedTime);
              // Update end time to maintain duration
              const newEndTime = new Date(selectedTime);
              newEndTime.setMinutes(newEndTime.getMinutes() + duration);
              setEndTime(newEndTime);
            }
          }}
        />
      )}

      {/* End Time Picker Modal */}
      {showEndTimePicker && (
        <DateTimePicker
          testID="endTimePicker"
          value={endTime}
          mode="time"
          is24Hour={false}
          display="default"
          onChange={(event, selectedTime) => {
            setShowEndTimePicker(false);
            if (selectedTime && event.type !== 'dismissed') {
              setEndTime(selectedTime);
              // Update duration based on new end time
              const durationMs = selectedTime.getTime() - startTime.getTime();
              const newDuration = Math.round(durationMs / (60 * 1000));
              setDuration(newDuration > 0 ? newDuration : 60);
            }
          }}
        />
      )}

      {/* Client Selection Modal */}
      <Portal>
        <Modal
          visible={clientModalVisible}
          onDismiss={() => setClientModalVisible(false)}
          contentContainerStyle={styles.modalContent}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Client</Text>
            <TouchableOpacity onPress={() => setClientModalVisible(false)}>
              <MaterialCommunityIcons name="close" size={24} color="#000" />
            </TouchableOpacity>
          </View>
          
          <Searchbar
            placeholder="Search clients..."
            onChangeText={setClientSearch}
            value={clientSearch}
            style={styles.searchBar}
          />
          
          <ScrollView style={styles.modalListContainer}>
            {filteredClients.length > 0 ? (
              filteredClients.map((client) => (
                <List.Item
                  key={client.id}
                  title={client.name}
                  description={client.phone}
                  onPress={() => {
                    setSelectedClient(client);
                    setClientModalVisible(false);
                  }}
                  left={props => <List.Icon {...props} icon="account" />}
                  style={styles.listItem}
                />
              ))
            ) : (
              <View style={styles.emptyList}>
                <Text>No clients found</Text>
              </View>
            )}
          </ScrollView>
        </Modal>
      </Portal>

      {/* Reminder Modal */}
      <Portal>
        <Modal
          visible={reminderModalVisible}
          onDismiss={() => setReminderModalVisible(false)}
          contentContainerStyle={styles.modalContent}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Reminder</Text>
            <TouchableOpacity onPress={() => setReminderModalVisible(false)}>
              <MaterialCommunityIcons name="close" size={24} color="#000" />
            </TouchableOpacity>
          </View>
          
          <List.Item
            title="No reminder"
            onPress={() => {
              setSendReminders(false);
              setReminderModalVisible(false);
            }}
            left={props => (
              <List.Icon 
                {...props} 
                icon={!sendReminders ? "check" : "bell-off-outline"} 
                color={!sendReminders ? "#8F0B0B" : "#666"}
              />
            )}
          />
          <Divider />
          
          <List.Item
            title="10 minutes before"
            onPress={() => {
              setSendReminders(true);
              setReminderTiming('10min');
              setReminderModalVisible(false);
            }}
            left={props => (
              <List.Icon 
                {...props} 
                icon={sendReminders && reminderTiming === '10min' ? "check" : "bell-outline"} 
                color={sendReminders && reminderTiming === '10min' ? "#8F0B0B" : "#666"}
              />
            )}
          />
          
          <List.Item
            title="1 hour before"
            onPress={() => {
              setSendReminders(true);
              setReminderTiming('1hr');
              setReminderModalVisible(false);
            }}
            left={props => (
              <List.Icon 
                {...props} 
                icon={sendReminders && reminderTiming === '1hr' ? "check" : "bell-outline"} 
                color={sendReminders && reminderTiming === '1hr' ? "#8F0B0B" : "#666"}
              />
            )}
          />
          
          <List.Item
            title="1 day before"
            onPress={() => {
              setSendReminders(true);
              setReminderTiming('1day');
              setReminderModalVisible(false);
            }}
            left={props => (
              <List.Icon 
                {...props} 
                icon={sendReminders && reminderTiming === '1day' ? "check" : "bell-outline"} 
                color={sendReminders && reminderTiming === '1day' ? "#8F0B0B" : "#666"}
              />
            )}
          />
        </Modal>
      </Portal>

      {/* Recurring Modal */}
      <Portal>
        <Modal
          visible={recurringModalVisible}
          onDismiss={() => setRecurringModalVisible(false)}
          contentContainerStyle={styles.modalContent}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Repeat</Text>
            <TouchableOpacity onPress={() => setRecurringModalVisible(false)}>
              <MaterialCommunityIcons name="close" size={24} color="#000" />
            </TouchableOpacity>
          </View>
          
          <List.Item
            title="Don't repeat"
            onPress={() => {
              setIsRecurring(false);
              setRecurringModalVisible(false);
            }}
            left={props => (
              <List.Icon 
                {...props} 
                icon={!isRecurring ? "check" : "calendar"} 
                color={!isRecurring ? "#8F0B0B" : "#666"}
              />
            )}
          />
          <Divider />
          
          <List.Item
            title="Every day"
            onPress={() => {
              setIsRecurring(true);
              setRecurringType('daily');
              setRecurringInterval(1);
              setRecurringModalVisible(false);
            }}
            left={props => (
              <List.Icon 
                {...props} 
                icon={isRecurring && recurringType === 'daily' && recurringInterval === 1 ? "check" : "calendar-today"} 
                color={isRecurring && recurringType === 'daily' && recurringInterval === 1 ? "#8F0B0B" : "#666"}
              />
            )}
          />
          
          <List.Item
            title="Every week"
            onPress={() => {
              setIsRecurring(true);
              setRecurringType('weekly');
              setRecurringInterval(1);
              setRecurringModalVisible(false);
            }}
            left={props => (
              <List.Icon 
                {...props} 
                icon={isRecurring && recurringType === 'weekly' && recurringInterval === 1 ? "check" : "calendar-week"} 
                color={isRecurring && recurringType === 'weekly' && recurringInterval === 1 ? "#8F0B0B" : "#666"}
              />
            )}
          />
          
          <List.Item
            title="Every month"
            onPress={() => {
              setIsRecurring(true);
              setRecurringType('monthly');
              setRecurringInterval(1);
              setRecurringModalVisible(false);
            }}
            left={props => (
              <List.Icon 
                {...props} 
                icon={isRecurring && recurringType === 'monthly' && recurringInterval === 1 ? "check" : "calendar-month"} 
                color={isRecurring && recurringType === 'monthly' && recurringInterval === 1 ? "#8F0B0B" : "#666"}
              />
            )}
          />
          
          <List.Item
            title="Every year"
            onPress={() => {
              setIsRecurring(true);
              setRecurringType('yearly');
              setRecurringInterval(1);
              setRecurringModalVisible(false);
            }}
            left={props => (
              <List.Icon 
                {...props} 
                icon={isRecurring && recurringType === 'yearly' && recurringInterval === 1 ? "check" : "calendar-text"} 
                color={isRecurring && recurringType === 'yearly' && recurringInterval === 1 ? "#8F0B0B" : "#666"}
              />
            )}
          />
          
          <Divider />
          
          <List.Item
            title="Custom..."
            onPress={() => {
              // This would open another modal to specify custom recurrence options
              setIsRecurring(true);
              // For now just use weekly as default
              if (!isRecurring) {
                setRecurringType('weekly');
                setRecurringInterval(1);
              }
              setRecurringModalVisible(false);
            }}
            left={props => (
              <List.Icon {...props} icon="calendar-edit" />
            )}
          />
        </Modal>
      </Portal>

      {/* Meeting Type Selection Modal */}
      <Portal>
        <Modal
          visible={meetingTypeModalVisible}
          onDismiss={() => setMeetingTypeModalVisible(false)}
          contentContainerStyle={styles.modalContent}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Service Type</Text>
            <TouchableOpacity onPress={() => setMeetingTypeModalVisible(false)}>
              <MaterialCommunityIcons name="close" size={24} color="#000" />
            </TouchableOpacity>
          </View>
          
          <Searchbar
            placeholder="Search services..."
            onChangeText={setMeetingTypeSearch}
            value={meetingTypeSearch}
            style={styles.searchBar}
          />
          
          <FlatList
            data={filteredMeetingTypes}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <List.Item
                key={item.id}
                title={item.name}
                description={item.description || `${item.duration} minutes`}
                onPress={() => {
                  setSelectedMeetingType(item);
                  
                  // Update duration based on selected meeting type
                  if (item.duration) {
                    setDuration(item.duration);
                    
                    // Update end time based on new duration
                    const newEndTime = new Date(startTime);
                    newEndTime.setMinutes(newEndTime.getMinutes() + item.duration);
                    setEndTime(newEndTime);
                  }
                  
                  setMeetingTypeModalVisible(false);
                }}
                left={props => (
                  <View style={[props.style, { justifyContent: 'center' }]}>
                    <View style={[styles.colorDot, { backgroundColor: item.color || '#8F0B0B' }]} />
                  </View>
                )}
                right={props => selectedMeetingType?.id === item.id ? (
                  <List.Icon {...props} icon="check" color="#8F0B0B" />
                ) : null}
                style={styles.listItem}
              />
            )}
            contentContainerStyle={[
              filteredMeetingTypes.length === 0 ? { flex: 1 } : {},
              styles.meetingTypesList
            ]}
            ListEmptyComponent={
              <View style={styles.emptyList}>
                <Text>No service types found</Text>
              </View>
            }
            ListFooterComponent={
              <Button
                mode="contained"
                onPress={() => {
                  setMeetingTypeModalVisible(false);
                  setNewServiceModalVisible(true);
                }}
                style={styles.addServiceButton}
                labelStyle={styles.addServiceButtonLabel}
                buttonColor="#8F0B0B"
                icon="plus"
              >
                Add New Service Type
              </Button>
            }
          />
        </Modal>
      </Portal>

      {/* New Service Type Modal */}
      <Portal>
        <Modal
          visible={newServiceModalVisible}
          onDismiss={() => setNewServiceModalVisible(false)}
          contentContainerStyle={styles.modalContent}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add New Service Type</Text>
            <TouchableOpacity onPress={() => setNewServiceModalVisible(false)}>
              <MaterialCommunityIcons name="close" size={24} color="#000" />
            </TouchableOpacity>
          </View>
          
          {/* Service Name */}
          <TextInput
            label="Service Name"
            value={newServiceName}
            onChangeText={setNewServiceName}
            mode="outlined"
            style={styles.modalInput}
            error={newServiceName.trim() === ''}
          />
          
          {/* Service Duration */}
          <TextInput
            label="Duration (minutes)"
            value={newServiceDuration}
            onChangeText={setNewServiceDuration}
            mode="outlined"
            style={styles.modalInput}
            keyboardType="number-pad"
            error={isNaN(parseInt(newServiceDuration)) || parseInt(newServiceDuration) <= 0}
          />
          
          {/* Service Color */}
          <Text style={styles.colorPickerLabel}>Service Color:</Text>
          <View style={styles.colorPickerContainer}>
            {predefinedColors.map((color) => (
              <TouchableOpacity
                key={color}
                style={[
                  styles.colorOption,
                  { backgroundColor: color },
                  newServiceColor === color && styles.selectedColorOption
                ]}
                onPress={() => setNewServiceColor(color)}
              />
            ))}
          </View>
          
          {/* Service Description */}
          <TextInput
            label="Description (optional)"
            value={newServiceDescription}
            onChangeText={setNewServiceDescription}
            mode="outlined"
            style={styles.modalInput}
            multiline
          />
          
          {/* Submit Button */}
          <Button
            mode="contained"
            onPress={createNewServiceType}
            style={styles.saveButton}
            buttonColor="#8F0B0B"
            loading={loading}
            disabled={!newServiceName.trim() || isNaN(parseInt(newServiceDuration)) || parseInt(newServiceDuration) <= 0}
          >
            Create Service Type
          </Button>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollView: {
    flex: 1,
  },
  formContainer: {
    padding: 0,
  },
  input: {
    marginBottom: 8,
    backgroundColor: '#FFF',
  },
  saveButton: {
    marginTop: 16,
    marginBottom: 32,
    marginHorizontal: 16,
    paddingVertical: 8,
  },
  rowContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFF',
  },
  rowWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rowLabel: {
    fontSize: 16,
    marginLeft: 16,
    color: '#333',
  },
  rowText: {
    fontSize: 16,
    marginLeft: 16,
    color: '#333',
    flex: 1,
  },
  placeholderText: {
    fontSize: 16,
    marginLeft: 16,
    color: '#999',
    flex: 1,
  },
  inlineInput: {
    flex: 1,
    marginLeft: 16,
    backgroundColor: 'transparent',
  },
  dateTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 16,
    color: '#333',
  },
  timeText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 8,
  },
  timeButton: {
    padding: 8,
    borderRadius: 4,
  },
  iconButton: {
    padding: 8,
  },
  errorText: {
    paddingHorizontal: 16,
    marginBottom: 8,
    color: '#8F0B0B',
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 8,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  searchBar: {
    marginBottom: 16,
  },
  modalListContainer: {
    maxHeight: 400,
  },
  listItem: {
    paddingVertical: 8,
  },
  emptyList: {
    padding: 20,
    alignItems: 'center',
  },
  pastAppointmentBanner: {
    backgroundColor: '#F44336',
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pastAppointmentText: {
    color: 'white',
    marginLeft: 8,
    fontWeight: 'bold',
  },
  touchableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  meetingTypesList: {
    paddingBottom: 20,
  },
  addServiceButton: {
    marginTop: 16,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  addServiceButtonLabel: {
    fontSize: 14,
  },
  modalInput: {
    marginBottom: 16,
    backgroundColor: '#FFF',
  },
  colorPickerLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
    marginTop: 8,
  },
  colorPickerContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
    justifyContent: 'space-between',
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#DDD',
  },
  selectedColorOption: {
    borderWidth: 2,
    borderColor: '#000',
  },
}); 