import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Card, Button, useTheme } from 'react-native-paper';
import { useAuth } from '../../../contexts/AuthContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function DashboardScreen() {
  const { user, signOut } = useAuth();
  const theme = useTheme();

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
        <Text variant="titleMedium" style={styles.sectionTitle}>
          Today's Overview
        </Text>
        <View style={styles.statsGrid}>
          <Card style={styles.statsCard}>
            <Card.Content>
              <Text variant="titleLarge">0</Text>
              <Text variant="bodyMedium">Active Generators</Text>
            </Card.Content>
          </Card>
          <Card style={styles.statsCard}>
            <Card.Content>
              <Text variant="titleLarge">0</Text>
              <Text variant="bodyMedium">Messages Sent</Text>
            </Card.Content>
          </Card>
          <Card style={styles.statsCard}>
            <Card.Content>
              <Text variant="titleLarge">0</Text>
              <Text variant="bodyMedium">New Clients</Text>
            </Card.Content>
          </Card>
          <Card style={styles.statsCard}>
            <Card.Content>
              <Text variant="titleLarge">0</Text>
              <Text variant="bodyMedium">Responses</Text>
            </Card.Content>
          </Card>
        </View>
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
    padding: 20,
  },
  sectionTitle: {
    marginBottom: 15,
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
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statsCard: {
    width: '48%',
    marginBottom: 10,
  },
  signOutButton: {
    margin: 20,
  },
});
