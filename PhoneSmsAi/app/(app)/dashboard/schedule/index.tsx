import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Card, Button, Chip } from 'react-native-paper';
import { router } from 'expo-router';
import { supabase } from '../../../../lib/supabase';
import { useCompanyStore } from '../../../../src/stores/CompanyStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { format } from 'date-fns';

type Meeting = {
  id: string;
  title: string;
  meeting_time: string;
  duration: number;
  client_name: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
};

export default function ScheduleScreen() {
  const { company } = useCompanyStore();
  const [upcomingMeetings, setUpcomingMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (company?.id) {
      fetchMeetings();
    }
  }, [company?.id]);

  const fetchMeetings = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('meetings')
        .select(`
          id,
          title,
          meeting_time,
          duration,
          status,
          clients (
            name
          )
        `)
        .eq('company_id', company?.id)
        .eq('status', 'scheduled')
        .order('meeting_time', { ascending: true })
        .limit(5);

      if (error) throw error;

      const formattedMeetings = data.map(meeting => ({
        id: meeting.id,
        title: meeting.title,
        meeting_time: meeting.meeting_time,
        duration: meeting.duration,
        client_name: meeting.clients?.name || 'Unknown Client',
        status: meeting.status
      }));

      setUpcomingMeetings(formattedMeetings);
    } catch (error) {
      console.error('Error fetching meetings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMeeting = () => {
    router.push('/dashboard/schedule/new');
  };

  const handleManageAvailability = () => {
    router.push('/dashboard/schedule/availability');
  };

  const handleMeetingPress = (meeting: Meeting) => {
    router.push(`/dashboard/schedule/${meeting.id}`);
  };

  const renderStatusChip = (status: string) => {
    let color = '';
    switch (status) {
      case 'scheduled':
        color = '#2196F3';
        break;
      case 'completed':
        color = '#4CAF50';
        break;
      case 'cancelled':
        color = '#F44336';
        break;
      case 'no_show':
        color = '#FFC107';
        break;
      default:
        color = '#9E9E9E';
    }

    return (
      <Chip style={{ backgroundColor: color, marginLeft: 8 }}>
        <Text style={{ color: 'white', fontSize: 12 }}>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </Text>
      </Chip>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineMedium">Schedule</Text>
        <View style={styles.actions}>
          <Button
            mode="contained"
            onPress={handleCreateMeeting}
            style={styles.button}
            icon="calendar-plus"
          >
            New Meeting
          </Button>
          <Button
            mode="outlined"
            onPress={handleManageAvailability}
            style={[styles.button, styles.outlineButton]}
            icon="clock-outline"
          >
            Availability
          </Button>
        </View>
      </View>

      <Card style={styles.card}>
        <Card.Title title="Upcoming Meetings" />
        <Card.Content>
          {loading ? (
            <Text>Loading meetings...</Text>
          ) : upcomingMeetings.length === 0 ? (
            <Text>No upcoming meetings scheduled.</Text>
          ) : (
            upcomingMeetings.map(meeting => (
              <TouchableOpacity
                key={meeting.id}
                style={styles.meetingItem}
                onPress={() => handleMeetingPress(meeting)}
              >
                <View style={styles.meetingHeader}>
                  <Text variant="titleMedium">{meeting.title}</Text>
                  {renderStatusChip(meeting.status)}
                </View>
                <View style={styles.meetingDetails}>
                  <View style={styles.meetingDetail}>
                    <MaterialCommunityIcons name="clock-outline" size={16} color="#666" />
                    <Text style={styles.detailText}>
                      {format(new Date(meeting.meeting_time), 'MMM d, yyyy - h:mm a')} 
                      ({meeting.duration} min)
                    </Text>
                  </View>
                  <View style={styles.meetingDetail}>
                    <MaterialCommunityIcons name="account" size={16} color="#666" />
                    <Text style={styles.detailText}>{meeting.client_name}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}

          <Button
            mode="text"
            onPress={() => router.push('/dashboard/schedule')}
            style={{ marginTop: 16 }}
          >
            View All Meetings
          </Button>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 16,
    backgroundColor: 'white',
  },
  actions: {
    flexDirection: 'row',
    marginTop: 16,
  },
  button: {
    marginRight: 8,
    backgroundColor: '#8F0B0B',
  },
  outlineButton: {
    borderColor: '#8F0B0B',
    borderWidth: 1,
  },
  card: {
    margin: 16,
  },
  meetingItem: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#8F0B0B',
  },
  meetingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  meetingDetails: {
    marginTop: 8,
  },
  meetingDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  detailText: {
    marginLeft: 8,
    color: '#444',
  },
}); 