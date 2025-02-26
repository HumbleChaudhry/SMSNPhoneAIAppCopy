import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { Text, Card, Button, useTheme } from 'react-native-paper';
import { useAuth } from '../../../contexts/AuthContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { useCompanyUpdates } from '../../../src/hooks/useCompanyUpdates';
import { CompanyMetrics } from '../../../src/types';  // Import instead of redefining

// Metric Card Component
interface MetricCardProps {
  title: string;
  value: number;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  trend?: number;
}

function MetricCard({ title, value, icon, trend }: MetricCardProps) {
  return (
    <Card style={styles.metricCard}>
      <Card.Content>
        <View style={styles.metricHeader}>
          <MaterialCommunityIcons
            name={icon}
            size={24}
            color="#ff0000"
          />
          <Text variant="titleMedium" style={styles.metricTitle}>{title}</Text>
        </View>
        <Text variant="displaySmall" style={styles.metricValue}>{value}</Text>
        {trend !== undefined && (
          <View style={styles.trend}>
            <MaterialCommunityIcons
              name={trend >= 0 ? 'trending-up' : 'trending-down'}
              size={20}
              color={trend >= 0 ? '#00ff00' : '#ff0000'}
            />
            <Text
              style={[
                styles.trendText,
                { color: trend >= 0 ? '#00ff00' : '#ff0000' }
              ]}
            >
              {Math.abs(trend)}%
            </Text>
          </View>
        )}
      </Card.Content>
    </Card>
  );
}

// Activity Feed Item Component
interface ActivityItemProps {
  type: 'message' | 'client' | 'generator';
  title: string;
  timestamp: string;
}

function ActivityItem({ type, title, timestamp }: ActivityItemProps) {
  const icons: Record<ActivityItemProps['type'], keyof typeof MaterialCommunityIcons.glyphMap> = {
    message: 'message-text',
    client: 'account',
    generator: 'robot',
  };

  return (
    <View style={styles.activityItem}>
      <View style={styles.activityContent}>
        <MaterialCommunityIcons
          name={icons[type]}
          size={24}
          color="#ff0000"
        />
        <View style={styles.activityText}>
          <Text style={{ color: '#000' }}>{title}</Text>
          <Text style={styles.timestamp}>{timestamp}</Text>
        </View>
      </View>
    </View>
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
  icon: keyof typeof MaterialCommunityIcons.glyphMap;  // Properly type the icon prop
  title: string;
  onPress: () => void;
}

// Update the QuickAction component with proper typing
const QuickAction = ({ icon, title, onPress }: QuickActionProps) => (
  <Card style={styles.actionCard} onPress={onPress}>
    <Card.Content style={styles.actionContent}>
      <MaterialCommunityIcons
        name={icon}
        size={32}
        color="#ff0000"
      />
      <Text style={styles.actionTitle}>{title}</Text>
    </Card.Content>
  </Card>
);

export default function DashboardScreen() {
  const { user, signOut } = useAuth();
  const theme = useTheme();
  const { company } = useCompanyStore();
  
  const defaultMetrics: CompanyMetrics = {
    clientCount: 0,
    messageCount: 0,
    generatorCount: 0,
    successRate: 0
  };

  // Use type assertion to ensure TypeScript knows the shape
  const metrics = (company?.metrics || defaultMetrics) as CompanyMetrics;

  // Enable real-time updates
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await useCompanyUpdates();  // Use existing fetch hook
    setRefreshing(false);
  }, []);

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
            onPress={() => {
              /* TODO: Navigate to add client */
            }}
          />
          <QuickAction
            icon="robot"
            title="New Generator"
            onPress={() => {
              /* TODO: Navigate to create generator */
            }}
          />
          <QuickAction
            icon="message-plus"
            title="Send Message"
            onPress={() => {
              /* TODO: Navigate to send message */
            }}
          />
          <QuickAction
            icon="chart-box"
            title="View Reports"
            onPress={() => {
              /* TODO: Navigate to reports */
            }}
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
            trend={5}
          />
          <MetricCard
            title="Messages"
            value={metrics.messageCount}
            icon="message-text"
            trend={-2}
          />
          <MetricCard
            title="Generators"
            value={metrics.generatorCount}
            icon="robot"
            trend={10}
          />
          <MetricCard
            title="Success Rate"
            value={metrics.successRate}
            icon="check-circle"
            trend={3}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text variant="titleLarge" style={styles.sectionTitle}>
          Recent Activity
        </Text>
        <ActivityItem
          type="message"
          title="New message sent to John Doe"
          timestamp="5 mins ago"
        />
        <ActivityItem
          type="client"
          title="Added new client: Sarah Smith"
          timestamp="2 hours ago"
        />
        <ActivityItem
          type="generator"
          title="Created follow-up generator"
          timestamp="Yesterday"
        />
      </View>

      <Button 
        mode="outlined" 
        onPress={signOut} 
        style={styles.signOutButton}
        textColor="#ff0000"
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
    borderColor: '#ff000020',
    shadowColor: '#ff0000',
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
    width: '48%',
    marginBottom: 12,
    backgroundColor: '#f8f8f8',
    elevation: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ff000020',
    shadowColor: '#ff0000',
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
  trend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  trendText: {
    fontSize: 14,
  },
  activityItem: {
    marginBottom: 8,
    backgroundColor: '#f8f8f8',
    padding: 12,
    borderRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#ff000020',
    shadowColor: '#ff0000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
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
    borderColor: '#ff0000',
    borderWidth: 2,
  },
});
