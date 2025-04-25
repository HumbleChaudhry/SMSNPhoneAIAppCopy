import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  FlatList,
  Platform,
  Animated,
} from 'react-native';
import { Text, Card, Button, useTheme } from 'react-native-paper';
import { useAuth } from '../../../contexts/AuthContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { useCompanyUpdates } from '../../../src/hooks/useCompanyUpdates';
import { CompanyMetrics } from '../../../src/types';
import { router } from 'expo-router';
import { supabase } from '../../../lib/supabase';
import { format } from 'date-fns';

// Metric Card Component
interface MetricCardProps {
  title: string;
  value: number;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  onPress: () => void;
}

function MetricCard({ title, value, icon, onPress }: MetricCardProps) {
  return (
    <TouchableOpacity onPress={onPress} style={{ width: '48%' }}>
      <Card style={styles.metricCard}>
        <Card.Content>
          <View style={styles.metricHeader}>
            <MaterialCommunityIcons name={icon} size={24} color="#8F0B0B" />
            <Text variant="titleMedium" style={styles.metricTitle}>
              {title}
            </Text>
          </View>
          <Text variant="displaySmall" style={styles.metricValue}>
            {value}
          </Text>
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );
}

// Settings Card Component
function SettingsCard({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={{ width: '48%' }}>
      <Card style={styles.metricCard}>
        <Card.Content>
          <View style={styles.metricHeader}>
            <MaterialCommunityIcons name="cog" size={24} color="#8F0B0B" />
            <Text variant="titleMedium" style={styles.metricTitle}>
              Settings
            </Text>
          </View>
          <View style={styles.settingsContent}>
            <Text
              variant="displaySmall"
              style={[styles.metricValue, { opacity: 0 }]}
            >
              0
            </Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={30}
              color="#8F0B0B"
              style={styles.settingsIcon}
            />
          </View>
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );
}

// Activity Feed Item Component
interface ActivityItemProps {
  type: string;
  title: string;
  timestamp: string;
  id: string;
}

function ActivityItem({ type, title, timestamp, id }: ActivityItemProps) {
  let icon: keyof typeof MaterialCommunityIcons.glyphMap = 'information';

  switch (type) {
    case 'message':
      icon = 'message-text';
      break;
    case 'client':
      icon = 'account';
      break;
    case 'generator':
      icon = 'robot';
      break;
    case 'system':
      icon = 'check-circle';
      break;
    default:
      icon = 'information';
  }

  const handlePress = () => {
    switch (type) {
      case 'client':
        router.push(`/clients/${id}`);
        break;
      case 'message':
        router.push(`/messages/${id}`);
        break;
      case 'generator':
        router.push(`/generators/${id}`);
        break;
      default:
        // No navigation for system or other activity types
        break;
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={styles.activityItem}
      disabled={type === 'system'}
    >
      <View style={styles.activityContent}>
        <MaterialCommunityIcons name={icon} size={24} color="#8F0B0B" />
        <View style={styles.activityText}>
          <Text style={{ color: '#000' }}>{title}</Text>
          <Text style={styles.timestamp}>{timestamp}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// For icon props
interface IconProps {
  name: keyof typeof MaterialCommunityIcons.glyphMap;
  size: number;
  color: string;
}

// Add proper typing for QuickAction props
interface QuickActionProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  onPress: () => void;
}

// Update the QuickAction component with proper typing
const QuickAction = ({ icon, title, onPress }: QuickActionProps) => (
  <Card style={styles.actionCard} onPress={onPress}>
    <Card.Content style={styles.actionContent}>
      <MaterialCommunityIcons name={icon} size={32} color="#8F0B0B" />
      <Text style={styles.actionTitle}>{title}</Text>
    </Card.Content>
  </Card>
);

interface Activity {
  id: string;
  type: string;
  title: string;
  timestamp: string;
  reference_id?: string;
}

export default function DashboardScreen() {
  const { user, signOut } = useAuth();
  const theme = useTheme();
  const { company } = useCompanyStore();

  const defaultMetrics: CompanyMetrics = {
    clientCount: 0,
    messageCount: 0,
    generatorCount: 0,
    successRate: 0,
  };

  // Use type assertion to ensure TypeScript knows the shape
  const metrics = (company?.metrics || defaultMetrics) as CompanyMetrics;
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(false);
  const [upcomingMeetings, setUpcomingMeetings] = useState(0);

  // Enable real-time updates
  const [refreshing, setRefreshing] = useState(false);

  const fetchUpcomingMeetings = useCallback(async () => {
    if (!company?.id) return;

    try {
      // Get current date in ISO format
      const now = new Date().toISOString();

      // Fetch meetings that are scheduled in the future
      const { data, error, count } = await supabase
        .from('meetings')
        .select('*', { count: 'exact' })
        .eq('company_id', company.id)
        .eq('status', 'scheduled')
        .gt('meeting_time', now);

      if (error) throw error;

      setUpcomingMeetings(count || 0);
    } catch (error) {
      console.error('Error fetching upcoming meetings:', error);
    }
  }, [company?.id]);

  const fetchActivities = useCallback(async () => {
    if (!company?.id || loading) return;

    try {
      setLoading(true);
      // Fetch activities from the activities table
      const { data, error } = await supabase
        .from('activities')
        .select('*')
        .eq('company_id', company.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      // Format activities
      const formattedActivities: Activity[] = data.map((activity: any) => ({
        id: activity.id,
        type: activity.activity_type,
        title: activity.title,
        timestamp: formatTimestamp(activity.created_at),
        reference_id: activity.reference_id,
      }));

      setActivities(formattedActivities);
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setLoading(false);
    }
  }, [company?.id]);

  useEffect(() => {
    if (company?.id && !loading) {
      fetchActivities();
      fetchUpcomingMeetings();

      // Refresh company metrics to get latest generator count
      const { refreshMetrics } = useCompanyStore.getState();
      refreshMetrics(company.id);
    }
  }, [company?.id]);

  // Format timestamp for display
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.round(diffMs / 60000);
    const diffHours = Math.round(diffMs / 3600000);

    if (diffMins < 60) {
      return `${diffMins} ${diffMins === 1 ? 'min' : 'mins'} ago`;
    } else if (diffHours < 24) {
      return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
    } else if (diffHours < 48) {
      return 'Yesterday';
    } else {
      return format(date, 'MMM d, yyyy');
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      // Refresh all dashboard data
      await fetchActivities();
      await fetchUpcomingMeetings();

      // Add this to refresh company metrics
      if (company?.id) {
        const { refreshMetrics, refreshCompany } = useCompanyStore.getState();
        await refreshMetrics(company.id);
        await refreshCompany(company.id);
      }
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setRefreshing(false);
    }
  }, [fetchActivities, fetchUpcomingMeetings, company?.id]);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.section}>
        <Text variant="titleMedium" style={styles.sectionTitle}>
          Quick Actions
        </Text>
        <View style={styles.actionsGrid}>
          <QuickAction
            icon="account-plus"
            title="New Client"
            onPress={() => router.push('/clients/new')}
          />
          <QuickAction
            icon="robot"
            title="New Generator"
            onPress={() => router.push('/generators/new')}
          />
          <QuickAction
            icon="message-plus"
            title="Send Message"
            onPress={() => router.push('/messages/compose')}
          />
          <QuickAction
            icon="calendar"
            title="New Meeting"
            onPress={() => router.push('/schedule/new')}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text variant="titleLarge" style={styles.sectionTitle}>
          Overview
        </Text>
        <View style={styles.metricsGrid}>
          <MetricCard
            title="Clients"
            value={metrics.clientCount}
            icon="account-group"
            onPress={() => router.push('/clients')}
          />
          <MetricCard
            title="Messages"
            value={metrics.messageCount}
            icon="message-text"
            onPress={() => router.push('/messages')}
          />
          <MetricCard
            title="Generators"
            value={metrics.generatorCount}
            icon="robot"
            onPress={() => router.push('/generators')}
          />
          <MetricCard
            title="Agenda"
            value={upcomingMeetings}
            icon="calendar"
            onPress={() => router.push('/schedule')}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text variant="titleLarge" style={styles.sectionTitle}>
          Recent Activity
        </Text>
        <View style={styles.activityContainer}>
          {loading ? (
            <Text style={styles.noActivity}>Loading activities...</Text>
          ) : activities.length === 0 ? (
            <Text style={styles.noActivity}>No recent activity</Text>
          ) : (
            <ScrollView
              nestedScrollEnabled={true}
              style={styles.activityScroll}
              contentContainerStyle={styles.activityScrollContent}
              showsVerticalScrollIndicator={false}
              scrollEnabled={activities.length > 3}
            >
              {activities.slice(0, 20).map((item, index) => (
                <ActivityItem
                  key={`${item.type}-${item.id}-${index}`}
                  type={item.type}
                  title={item.title}
                  timestamp={item.timestamp}
                  id={item.reference_id || item.id}
                />
              ))}
            </ScrollView>
          )}
        </View>
      </View>

      <Button
        mode="outlined"
        onPress={signOut}
        style={styles.signOutButton}
        textColor="#8F0B0B"
      >
        Sign Out
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    marginBottom: 16,
    color: '#000',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionCard: {
    width: '48%',
    marginBottom: 10,
    backgroundColor: '#f8f8f8',
    elevation: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#8F0B0B20',
    shadowColor: '#8F0B0B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  actionContent: {
    alignItems: 'center',
    padding: 15,
  },
  actionTitle: {
    marginTop: 8,
    textAlign: 'center',
    color: '#000',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    width: '100%',
    marginBottom: 12,
    backgroundColor: '#f8f8f8',
    elevation: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#8F0B0B20',
    shadowColor: '#8F0B0B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  metricTitle: {
    color: '#000',
  },
  metricValue: {
    color: '#000',
  },
  settingsContent: {
    position: 'relative',
    height: 44,
    justifyContent: 'center',
  },
  settingsIcon: {
    position: 'absolute',
    right: 0,
    bottom: 0,
  },
  activityContainer: {
    height: 260,
    marginBottom: 16,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  activityScroll: {
    flex: 1,
  },
  activityScrollContent: {
    paddingVertical: 0,
  },
  activityItem: {
    height: 72,
    marginVertical: 5,
    marginHorizontal: 8,
    backgroundColor: '#f8f8f8',
    padding: 12,
    borderRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#8F0B0B10',
    shadowColor: '#8F0B0B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  activityContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  activityText: {
    flex: 1,
    color: '#000',
  },
  timestamp: {
    color: '#666',
  },
  signOutButton: {
    margin: 20,
    borderColor: '#8F0B0B',
    borderWidth: 2,
  },
  noActivity: {
    textAlign: 'center',
    padding: 20,
    color: '#666',
  },
});
