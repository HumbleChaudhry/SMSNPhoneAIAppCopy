import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Card, Button, useTheme } from 'react-native-paper';
import { useAuth } from '../../../contexts/AuthContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { useCompanyUpdates } from '../../../src/hooks/useCompanyUpdates';

// Metric Card Component
interface MetricCardProps {
  title: string;
  value: number;
  icon: string;
  trend?: number;
  color?: string;
}

function MetricCard({ title, value, icon, trend, color }: MetricCardProps) {
  const theme = useTheme();
  return (
    <Card style={styles.metricCard}>
      <Card.Content>
        <View style={styles.metricHeader}>
          <MaterialCommunityIcons
            name={icon}
            size={24}
            color={color || theme.colors.primary}
          />
          <Text variant="titleMedium">{title}</Text>
        </View>
        <Text variant="displaySmall">{value}</Text>
        {trend !== undefined && (
          <View style={styles.trend}>
            <MaterialCommunityIcons
              name={trend >= 0 ? 'trending-up' : 'trending-down'}
              size={20}
              color={trend >= 0 ? theme.colors.success : theme.colors.error}
            />
            <Text
              style={{
                color: trend >= 0 ? theme.colors.success : theme.colors.error,
              }}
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
  const theme = useTheme();
  const icons = {
    message: 'message-text',
    client: 'account',
    generator: 'robot',
  };

  return (
    <Card style={styles.activityItem}>
      <Card.Content style={styles.activityContent}>
        <MaterialCommunityIcons
          name={icons[type]}
          size={24}
          color={theme.colors.primary}
        />
        <View style={styles.activityText}>
          <Text variant="bodyLarge">{title}</Text>
          <Text variant="bodySmall" style={styles.timestamp}>
            {timestamp}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );
}

export default function DashboardScreen() {
  const { user, signOut } = useAuth();
  const theme = useTheme();
  const { company } = useCompanyStore();
  const metrics = company?.metrics || {
    clientCount: 0,
    messageCount: 0,
    generatorCount: 0,
    successRate: 0,
  };

  // Enable real-time updates
  useCompanyUpdates();

  const QuickAction = ({ icon, title, onPress }) => (
    <Card style={styles.actionCard} onPress={onPress}>
      <Card.Content style={styles.actionContent}>
        <MaterialCommunityIcons
          name={icon}
          size={32}
          color={theme.colors.primary}
        />
        <Text style={styles.actionTitle}>{title}</Text>
      </Card.Content>
    </Card>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineMedium" style={styles.welcome}>
          Welcome back,
        </Text>
        <Text variant="headlineSmall" style={styles.email}>
          {user?.email}
        </Text>
      </View>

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
            color="#4CAF50"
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

      <Button mode="outlined" onPress={signOut} style={styles.signOutButton}>
        Sign Out
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    backgroundColor: 'white',
  },
  welcome: {
    marginBottom: 4,
  },
  email: {
    opacity: 0.7,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionCard: {
    width: '48%',
    marginBottom: 10,
  },
  actionContent: {
    alignItems: 'center',
    padding: 15,
  },
  actionTitle: {
    marginTop: 8,
    textAlign: 'center',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    width: '48%',
    marginBottom: 12,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  trend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  activityItem: {
    marginBottom: 8,
  },
  activityContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  activityText: {
    flex: 1,
  },
  timestamp: {
    opacity: 0.7,
  },
  signOutButton: {
    margin: 20,
  },
});
