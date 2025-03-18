import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, FlatList } from 'react-native';
import { Text, Card, Button, Avatar, Chip, Divider, FAB, useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../../../../lib/supabase';
import { router } from 'expo-router';
import { format, parseISO, isToday, isTomorrow, addDays, isAfter, isBefore, startOfDay } from 'date-fns';
import { useCompanyStore } from '../../../../src/stores/CompanyStore';
import CalendarStrip from 'react-native-calendar-strip';

// Meeting type definition
interface Meeting {
  id: string;
  client_id: string;
  meeting_type_id: string;
  meeting_time: string;
  duration: number;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  notes?: string;
  client_name?: string;
  meeting_type_name?: string;
  meeting_type_duration?: number;
  meeting_type_color?: string;
  location?: string;
  is_virtual?: boolean;
  meeting_link?: string;
}

// Meeting type definition
interface MeetingType {
  id: string;
  name: string;
  duration: number;
  description?: string;
  color: string;
  requires_approval?: boolean;
}

export default function ScheduleScreen() {
  const theme = useTheme();
  const { company } = useCompanyStore();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [meetingTypes, setMeetingTypes] = useState<MeetingType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState<'day' | 'week'>('day');

  // Fetch meetings for the selected date
  const fetchMeetings = useCallback(async () => {
    if (!company?.id) return;
    
    try {
      setLoading(true);
      const startDate = startOfDay(selectedDate);
      let endDate;
      
      if (view === 'day') {
        endDate = addDays(startDate, 1);
      } else {
        endDate = addDays(startDate, 7);
      }

      // Fetch meetings with client and meeting type information
      const { data, error } = await supabase
        .from('meetings')
        .select(`
          *,
          clients(name, phone),
          meeting_types(name, duration, color)
        `)
        .eq('company_id', company.id)
        .gte('meeting_time', startDate.toISOString())
        .lt('meeting_time', endDate.toISOString())
        .order('meeting_time', { ascending: true });

      if (error) throw error;

      // Format the meetings with client and meeting type info
      const formattedMeetings = data.map(meeting => ({
        id: meeting.id,
        client_id: meeting.client_id,
        meeting_type_id: meeting.meeting_type_id,
        meeting_time: meeting.meeting_time,
        duration: meeting.duration,
        status: meeting.status,
        notes: meeting.notes,
        location: meeting.location,
        is_virtual: meeting.is_virtual,
        meeting_link: meeting.meeting_link,
        client_name: meeting.clients?.name || 'Unknown Client',
        meeting_type_name: meeting.meeting_types?.name || 'Unknown Service',
        meeting_type_duration: meeting.meeting_types?.duration || 60,
        meeting_type_color: meeting.meeting_types?.color || '#8F0B0B',
      }));

      setMeetings(formattedMeetings);
    } catch (error) {
      console.error('Error fetching meetings:', error);
    } finally {
      setLoading(false);
    }
  }, [company?.id, selectedDate, view]);

  // Fetch meeting types
  const fetchMeetingTypes = useCallback(async () => {
    if (!company?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('meeting_types')
        .select('*')
        .eq('company_id', company.id)
        .order('name', { ascending: true });

      if (error) throw error;
      setMeetingTypes(data);
    } catch (error) {
      console.error('Error fetching meeting types:', error);
    }
  }, [company?.id]);

  // Initial fetch
  useEffect(() => {
    fetchMeetings();
    fetchMeetingTypes();
  }, [fetchMeetings, fetchMeetingTypes]);

  // Handle refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchMeetings(), fetchMeetingTypes()]);
    setRefreshing(false);
  }, [fetchMeetings, fetchMeetingTypes]);

  // Format time for display
  const formatTime = (timeString: string) => {
    return format(parseISO(timeString), 'h:mm a');
  };

  // Format date for section headers
  const formatDate = (date: Date) => {
    if (isToday(date)) {
      return 'Today';
    } else if (isTomorrow(date)) {
      return 'Tomorrow';
    } else {
      return format(date, 'EEEE, MMMM d');
    }
  };

  // Render a meeting card
  const renderMeetingCard = ({ item }: { item: Meeting }) => {
    const startTime = parseISO(item.meeting_time);
    const endTime = new Date(startTime.getTime() + item.duration * 60000);
    
    return (
      <Card style={styles.appointmentCard} onPress={() => router.push(`/dashboard/schedule/${item.id}`)}>
        <Card.Content>
          <View style={styles.appointmentHeader}>
            <View style={[styles.colorDot, { backgroundColor: item.meeting_type_color }]} />
            <Text variant="titleMedium">{item.client_name}</Text>
            <Chip 
              mode="outlined" 
              style={[styles.statusChip, getStatusStyle(item.status)]} 
              textStyle={{ color: getStatusColor(item.status) }}
            >
              {item.status}
            </Chip>
          </View>
          
          <Divider style={styles.divider} />
          
          <View style={styles.appointmentDetails}>
            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="clock-outline" size={20} color="#666" />
              <Text>{formatTime(item.meeting_time)} - {format(endTime, 'h:mm a')}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="tag-outline" size={20} color="#666" />
              <Text>{item.meeting_type_name}</Text>
            </View>
            
            {item.location && (
              <View style={styles.detailRow}>
                <MaterialCommunityIcons 
                  name={item.is_virtual ? "video-outline" : "map-marker-outline"} 
                  size={20} 
                  color="#666" 
                />
                <Text numberOfLines={1}>{item.is_virtual ? 'Virtual Meeting' : item.location}</Text>
              </View>
            )}
            
            {item.notes && (
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="note-outline" size={20} color="#666" />
                <Text numberOfLines={1}>{item.notes}</Text>
              </View>
            )}
          </View>
        </Card.Content>
      </Card>
    );
  };

  // Get the background color for status chips
  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'scheduled':
        return { borderColor: '#4CAF50' };
      case 'completed':
        return { borderColor: '#2196F3' };
      case 'cancelled':
        return { borderColor: '#F44336' };
      case 'no_show':
        return { borderColor: '#FF9800' };
      default:
        return { borderColor: '#9E9E9E' };
    }
  };

  // Get text color for status
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return '#4CAF50';
      case 'completed':
        return '#2196F3';
      case 'cancelled':
        return '#F44336';
      case 'no_show':
        return '#FF9800';
      default:
        return '#9E9E9E';
    }
  };

  // Group meetings by time slots (for day view)
  const renderDayView = () => {
    if (meetings.length === 0) {
      return (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="calendar-blank" size={64} color="#ccc" />
          <Text style={styles.emptyStateText}>No appointments for this date</Text>
          <Button 
            mode="contained" 
            onPress={() => router.push('/dashboard/schedule/new')}
            style={{ backgroundColor: '#8F0B0B', marginTop: 20 }}
          >
            Add Appointment
          </Button>
        </View>
      );
    }

    return (
      <FlatList
        data={meetings}
        renderItem={renderMeetingCard}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.appointmentList}
        showsVerticalScrollIndicator={false}
      />
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        style={styles.scrollContainer}
      >
        {/* Calendar Strip */}
        <View style={styles.calendarContainer}>
          <CalendarStrip
            scrollable
            style={styles.calendarStrip}
            calendarColor={'#FFFFFF'}
            calendarHeaderStyle={styles.calendarHeader}
            dateNumberStyle={styles.dateNumber}
            dateNameStyle={styles.dateName}
            highlightDateNumberStyle={styles.highlightDateNumber}
            highlightDateNameStyle={styles.highlightDateName}
            disabledDateNameStyle={styles.disabledDateName}
            disabledDateNumberStyle={styles.disabledDateNumber}
            iconContainer={{flex: 0.1}}
            selectedDate={selectedDate}
            onDateSelected={date => setSelectedDate(date.toDate())}
            startingDate={new Date()}
            useIsoWeekday={false}
          />
        </View>
        
        {/* View Toggle */}
        <View style={styles.viewToggleContainer}>
          <TouchableOpacity
            style={[
              styles.viewToggleButton,
              view === 'day' && styles.viewToggleButtonActive
            ]}
            onPress={() => setView('day')}
          >
            <Text style={view === 'day' ? styles.viewToggleTextActive : styles.viewToggleText}>
              Day
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.viewToggleButton,
              view === 'week' && styles.viewToggleButtonActive
            ]}
            onPress={() => setView('week')}
          >
            <Text style={view === 'week' ? styles.viewToggleTextActive : styles.viewToggleText}>
              Week
            </Text>
          </TouchableOpacity>
        </View>

        {/* Date Header */}
        <View style={styles.dateHeaderContainer}>
          <Text style={styles.dateHeaderText}>{formatDate(selectedDate)}</Text>
          <View style={styles.statsSummary}>
            <Text style={styles.statsText}>
              {meetings.length} appointment{meetings.length !== 1 ? 's' : ''}
            </Text>
          </View>
        </View>

        {/* Meetings */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text>Loading appointments...</Text>
          </View>
        ) : (
          renderDayView()
        )}
      </ScrollView>
      
      {/* Add Meeting FAB */}
      <FAB
        icon="plus"
        style={styles.fab}
        color="#FFF"
        onPress={() => router.push('/dashboard/schedule/new')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContainer: {
    flex: 1,
  },
  calendarContainer: {
    backgroundColor: '#FFFFFF',
    paddingBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 8,
  },
  calendarStrip: {
    height: 100,
    paddingTop: 10,
    paddingBottom: 10,
  },
  calendarHeader: {
    color: '#000',
    fontSize: 14,
  },
  dateNumber: {
    color: '#000',
    fontSize: 16,
  },
  dateName: {
    color: '#666',
    fontSize: 12,
  },
  highlightDateNumber: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  highlightDateName: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  disabledDateName: {
    color: '#CCCCCC',
    fontSize: 12,
  },
  disabledDateNumberStyle: {
    color: '#CCCCCC',
    fontSize: 16,
  },
  viewToggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  viewToggleButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginHorizontal: 4,
  },
  viewToggleButtonActive: {
    backgroundColor: '#8F0B0B20',
  },
  viewToggleText: {
    color: '#666',
    fontWeight: '500',
  },
  viewToggleTextActive: {
    color: '#8F0B0B',
    fontWeight: '600',
  },
  dateHeaderContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  dateHeaderText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  statsSummary: {
    backgroundColor: '#8F0B0B10',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  statsText: {
    color: '#8F0B0B',
    fontSize: 12,
    fontWeight: '500',
  },
  appointmentList: {
    paddingHorizontal: 16,
    paddingBottom: 80,
  },
  appointmentCard: {
    marginBottom: 12,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  appointmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusChip: {
    marginLeft: 'auto',
    height: 28,
  },
  divider: {
    marginVertical: 8,
  },
  appointmentDetails: {
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#8F0B0B',
  },
}); 