import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, FlatList, Pressable, ActivityIndicator, SectionList } from 'react-native';
import { Text, Card, Button, Avatar, Chip, Divider, FAB, useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../../../../lib/supabase';
import { router } from 'expo-router';
import { format, parseISO, isToday, isTomorrow, addDays, isAfter, isBefore, startOfDay } from 'date-fns';
import { useCompanyStore } from '../../../../src/stores/CompanyStore';
import CalendarStrip from 'react-native-calendar-strip';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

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
  // Get today's date on initialization
  const today = new Date();
  const [selectedDate, setSelectedDate] = useState(today);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [meetingTypes, setMeetingTypes] = useState<MeetingType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState<'day' | 'week' | 'month'>('day');
  const [calendarKey, setCalendarKey] = useState(1);

  // Add this effect to ensure the calendar is interactive on first render
  useEffect(() => {
    // Force calendar to re-render after component mounts to fix clickability
    const timer = setTimeout(() => {
      setCalendarKey(prevKey => prevKey + 1);
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);

  // Fetch meetings for the selected date/range
  const fetchMeetings = useCallback(async () => {
    if (!company?.id) return;
    
    try {
      setLoading(true);
      const startDate = startOfDay(selectedDate);
      let endDate;
      
      if (view === 'day') {
        endDate = addDays(startDate, 1);
      } else if (view === 'week') {
        endDate = addDays(startDate, 7);
      } else {
        // Month view - fetch entire month
        const year = selectedDate.getFullYear();
        const month = selectedDate.getMonth();
        const nextMonth = new Date(year, month + 1, 1);
        endDate = nextMonth;
      }

      // Fetch meetings with client and meeting type information
      const { data, error } = await supabase
        .from('meetings')
        .select(`
          *,
          clients:client_id(id, name, phone),
          meeting_types:meeting_type_id(id, name, duration, color, description)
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
      Alert.alert('Error', 'Failed to load meetings');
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
  const formatTime = (timeString: string | null | undefined) => {
    if (!timeString) return '—';
    try {
      return format(new Date(timeString), 'h:mm a');
    } catch (error) {
      return '—';
    }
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

  // Group meetings by day for week/month views
  const groupMeetingsByDay = useCallback(() => {
    const grouped: { [key: string]: Meeting[] } = {};
    
    if (!meetings || meetings.length === 0) {
      return [];
    }
    
    meetings.forEach(meeting => {
      if (!meeting || !meeting.meeting_time) return;
      
      const date = new Date(meeting.meeting_time);
      const dayKey = format(date, 'yyyy-MM-dd');
      
      if (!grouped[dayKey]) {
        grouped[dayKey] = [];
      }
      
      grouped[dayKey].push(meeting);
    });
    
    return Object.entries(grouped).map(([dateStr, dayMeetings]) => ({
      date: new Date(dateStr),
      meetings: dayMeetings,
    }));
  }, [meetings]);

  // Ensure the date selection handler is properly set up
  const handleDateSelected = (date) => {
    setSelectedDate(date.toDate());
    // Trigger meetings fetch when date changes
    fetchMeetings();
  };

  // Handle view change
  const changeView = (newView) => {
    setView(newView);
    // Re-fetch meetings when view changes to get the correct date range
    fetchMeetings();
  };

  // Render a meeting card
  const renderMeetingCard = useCallback(({ item }: { item: Meeting }) => {
    if (!item || !item.meeting_time) {
      return null; // Skip rendering this card if data is invalid
    }
    
    const startTime = new Date(item.meeting_time);
    const endTime = new Date(startTime.getTime() + (item.duration || 60) * 60000);
    
    return (
      <Pressable
        key={item.id}
        style={({ pressed }) => [
          styles.meetingCard,
          pressed ? { opacity: 0.9 } : {}
        ]}
        onPress={() => router.push(`/dashboard/schedule/new?id=${item.id}`)}
      >
        <View style={styles.meetingHeader}>
          <View style={styles.meetingTitleRow}>
            <View style={[styles.statusDot, { backgroundColor: item.meeting_type_color || '#8F0B0B' }]} />
            <Text style={styles.meetingTitle}>{item.title || item.client_name || 'Untitled'}</Text>
          </View>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>{item.status || 'scheduled'}</Text>
          </View>
        </View>
        
        <View style={styles.meetingDetails}>
          <View style={styles.meetingDetailRow}>
            <MaterialCommunityIcons name="clock-outline" size={20} color="#666" />
            <Text style={styles.meetingDetailText}>
              {formatTime(item.meeting_time)}
            </Text>
          </View>
          
          <View style={styles.meetingDetailRow}>
            <MaterialCommunityIcons name="tag-outline" size={20} color="#666" />
            <Text style={styles.meetingDetailText}>{item.meeting_type_name || 'Appointment'}</Text>
          </View>
          
          <View style={styles.meetingDetailRow}>
            <MaterialCommunityIcons 
              name={item.is_virtual ? "video-outline" : "map-marker-outline"} 
              size={20} 
              color="#666" 
            />
            <Text style={styles.meetingDetailText}>
              {item.location || (item.is_virtual ? 'Virtual Meeting' : 'Phone Call')}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  }, []);

  // Render the day view
  const renderDayView = () => {
    if (loading) {
      return (
        <View style={styles.emptyStateContainer}>
          <ActivityIndicator size="large" color="#8F0B0B" />
        </View>
      );
    }

    if (!meetings || meetings.length === 0) {
      return (
        <View style={styles.emptyStateContainer}>
          <MaterialCommunityIcons name="calendar-blank" size={48} color="#CCC" />
          <Text style={styles.emptyStateText}>No appointments scheduled</Text>
          <Button 
            mode="contained" 
            onPress={() => router.push('/dashboard/schedule/new')}
            buttonColor="#8F0B0B"
            style={styles.addButton}
          >
            Add Appointment
          </Button>
        </View>
      );
    }

    return (
      <FlatList
        data={meetings}
        keyExtractor={(item) => item?.id || Math.random().toString()}
        renderItem={renderMeetingCard}
        contentContainerStyle={styles.meetingsList}
        showsVerticalScrollIndicator={true}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    );
  };

  // Render the week view
  const renderWeekView = () => {
    const groupedByDay = groupMeetingsByDay();
    
    if (loading) {
      return (
        <View style={styles.emptyStateContainer}>
          <ActivityIndicator size="large" color="#8F0B0B" />
        </View>
      );
    }
    
    if (!groupedByDay || groupedByDay.length === 0) {
      return (
        <View style={styles.emptyStateContainer}>
          <MaterialCommunityIcons name="calendar-blank" size={48} color="#CCC" />
          <Text style={styles.emptyStateText}>No appointments scheduled this week</Text>
          <Button 
            mode="contained" 
            onPress={() => router.push('/dashboard/schedule/new')}
            buttonColor="#8F0B0B"
            style={styles.addButton}
          >
            Add Appointment
          </Button>
        </View>
      );
    }
    
    // Use SectionList instead of nested FlatList/ScrollView
    return (
      <SectionList
        sections={groupedByDay.map(({ date, meetings }) => ({
          title: format(date, 'EEEE, MMMM d'),
          data: meetings
        }))}
        keyExtractor={(item) => item?.id || Math.random().toString()}
        renderItem={renderMeetingCard}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.dayHeader}>{title}</Text>
        )}
        contentContainerStyle={styles.meetingsList}
        showsVerticalScrollIndicator={true}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    );
  };

  // Render the month view
  const renderMonthView = () => {
    const groupedByDay = groupMeetingsByDay();
    
    if (loading) {
      return (
        <View style={styles.emptyStateContainer}>
          <ActivityIndicator size="large" color="#8F0B0B" />
        </View>
      );
    }
    
    if (!groupedByDay || groupedByDay.length === 0) {
      return (
        <View style={styles.emptyStateContainer}>
          <MaterialCommunityIcons name="calendar-blank" size={48} color="#CCC" />
          <Text style={styles.emptyStateText}>No appointments scheduled this month</Text>
          <Button 
            mode="contained" 
            onPress={() => router.push('/dashboard/schedule/new')}
            buttonColor="#8F0B0B"
            style={styles.addButton}
          >
            Add Appointment
          </Button>
        </View>
      );
    }
    
    // Use SectionList for month view too
    return (
      <SectionList
        sections={groupedByDay.map(({ date, meetings }) => ({
          title: format(date, 'EEEE, MMMM d'),
          data: meetings
        }))}
        keyExtractor={(item) => item?.id || Math.random().toString()}
        renderItem={renderMeetingCard}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.dayHeader}>{title}</Text>
        )}
        contentContainerStyle={styles.meetingsList}
        showsVerticalScrollIndicator={true}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    );
  };

  // Render the appropriate view based on selection
  const renderCurrentView = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <Text>Loading appointments...</Text>
        </View>
      );
    }

    switch (view) {
      case 'day':
        return renderDayView();
      case 'week':
        return renderWeekView();
      case 'month':
        return renderMonthView();
      default:
        return renderDayView();
    }
  };

  // Add a focus effect to check for data changes and refresh
  useFocusEffect(
    useCallback(() => {
      const checkForDataChanges = async () => {
        try {
          const dataChanged = await AsyncStorage.getItem('MEETINGS_DATA_CHANGED');
          if (dataChanged === 'true') {
            // Clear the flag
            await AsyncStorage.setItem('MEETINGS_DATA_CHANGED', 'false');
            // Refresh the data
            fetchMeetings();
            fetchMeetingTypes();
          }
        } catch (error) {
          console.error('Error checking for data changes:', error);
        }
      };
      
      checkForDataChanges();
      
      return () => {
        // Cleanup if needed
      };
    }, [fetchMeetings, fetchMeetingTypes])
  );

  // Also add Supabase real-time subscription to listen for changes to meetings
  useEffect(() => {
    // Subscribe to changes in the meetings table
    let meetingsSubscription;
    
    if (company?.id) {
      meetingsSubscription = supabase
        .channel('meetings-changes')
        .on(
          'postgres_changes',
          {
            event: '*', // Listen for all events (INSERT, UPDATE, DELETE)
            schema: 'public',
            table: 'meetings',
            filter: `company_id=eq.${company.id}`,
          },
          (payload) => {
            // When a change occurs, refresh the meetings data
            fetchMeetings();
          }
        )
        .subscribe();
    }
    
    // Clean up subscription on unmount
    return () => {
      if (meetingsSubscription) {
        supabase.removeChannel(meetingsSubscription);
      }
    };
  }, [company?.id, fetchMeetings]);

  return (
    <View style={styles.container}>
      <View style={styles.scrollContainer}>
        {/* Calendar Strip */}
        <View style={styles.calendarContainer}>
          <CalendarStrip
            key={calendarKey}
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
            onDateSelected={handleDateSelected}
            
            // Keep only the essential properties for correct centering and selection
            startingDate={new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3)}
            numDaysInWeek={7}
            showMonth={true}
            
            // Styles for better display
            highlightDateContainerStyle={styles.highlightDateContainer}
            
            // Make sure the centered item has enough space around it
            dayComponentWidth={60}
            
            // Allow free scrolling
            minDate={undefined}
            maxDate={undefined}
          />
        </View>
        
        {/* View Toggle */}
        <View style={styles.viewToggleContainer}>
          <TouchableOpacity
            style={[
              styles.viewToggleButton,
              view === 'day' && styles.viewToggleButtonActive
            ]}
            onPress={() => changeView('day')}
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
            onPress={() => changeView('week')}
          >
            <Text style={view === 'week' ? styles.viewToggleTextActive : styles.viewToggleText}>
              Week
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.viewToggleButton,
              view === 'month' && styles.viewToggleButtonActive
            ]}
            onPress={() => changeView('month')}
          >
            <Text style={view === 'month' ? styles.viewToggleTextActive : styles.viewToggleText}>
              Month
            </Text>
          </TouchableOpacity>
        </View>

        {/* Date Header */}
        <View style={styles.dateHeaderContainer}>
          <Text style={styles.dateHeaderText}>
            {view === 'day' 
              ? formatDate(selectedDate)
              : view === 'week'
                ? `Week of ${format(selectedDate, 'MMMM d')}`
                : format(selectedDate, 'MMMM yyyy')}
          </Text>
          <View style={styles.statsSummary}>
            <Text style={styles.statsText}>
              {meetings.length} appointment{meetings.length !== 1 ? 's' : ''}
            </Text>
          </View>
        </View>

        {/* Render the current view */}
        {renderCurrentView()}
      </View>
      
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
    marginBottom: 8,
  },
  calendarStrip: {
    height: 110,
    paddingTop: 10,
    paddingBottom: 10,
  },
  calendarHeader: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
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
    color: '#8F0B0B',
    fontSize: 22,
    fontWeight: 'bold',
  },
  highlightDateName: {
    color: '#8F0B0B',
    fontSize: 14,
    fontWeight: 'bold',
  },
  highlightDateContainer: {
    backgroundColor: '#8F0B0B10',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#8F0B0B',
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
  daySection: {
    marginBottom: 20,
  },
  daySectionHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  monthViewCard: {
    marginBottom: 8,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  monthViewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  monthViewItemContent: {
    flex: 1,
    marginLeft: 10,
  },
  monthViewItemTime: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  monthViewItemClient: {
    fontSize: 14,
    color: '#333',
  },
  monthViewItemService: {
    fontSize: 12,
    color: '#666',
  },
  meetingCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  meetingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  meetingTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  meetingTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  statusBadge: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 12,
    color: '#666',
  },
  meetingDetails: {
    marginTop: 8,
  },
  meetingDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  meetingDetailText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#444',
  },
  meetingsList: {
    padding: 16,
  },
  dayGroup: {
    marginBottom: 16,
  },
  dayHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  addButton: {
    marginTop: 8,
  },
  contentContainer: {
    flex: 1,
  },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f5f5f5',
  },
  todayText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  appointmentCount: {
    fontSize: 14,
    color: '#666',
    backgroundColor: '#eeeeee',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
}); 