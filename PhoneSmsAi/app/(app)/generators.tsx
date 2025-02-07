import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, FAB, Card, Button, Badge, useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function GeneratorsScreen() {
  const theme = useTheme();

  // Placeholder data
  const generators = [
    {
      id: 1,
      name: 'Follow-up Generator',
      status: 'active',
      type: 'follow-up',
      nextRun: '2 hours',
      clientCount: 15,
    },
    {
      id: 2,
      name: 'Welcome Message',
      status: 'paused',
      type: 'welcome',
      nextRun: 'paused',
      clientCount: 5,
    },
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return theme.colors.primary;
      case 'paused':
        return theme.colors.error;
      default:
        return theme.colors.disabled;
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.list}>
        {generators.map((generator) => (
          <Card key={generator.id} style={styles.card}>
            <Card.Content>
              <View style={styles.headerRow}>
                <View style={styles.titleContainer}>
                  <Text variant="titleMedium">{generator.name}</Text>
                  <Badge
                    style={[
                      styles.badge,
                      { backgroundColor: getStatusColor(generator.status) },
                    ]}
                  >
                    {generator.status}
                  </Badge>
                </View>
                <MaterialCommunityIcons
                  name={
                    generator.type === 'follow-up' ? 'refresh' : 'account-plus'
                  }
                  size={24}
                  color={theme.colors.primary}
                />
              </View>

              <View style={styles.statsRow}>
                <View style={styles.stat}>
                  <Text variant="bodySmall">Next Run</Text>
                  <Text variant="bodyMedium">{generator.nextRun}</Text>
                </View>
                <View style={styles.stat}>
                  <Text variant="bodySmall">Clients</Text>
                  <Text variant="bodyMedium">{generator.clientCount}</Text>
                </View>
              </View>

              <View style={styles.actions}>
                <Button
                  mode="outlined"
                  onPress={() => {}}
                  style={styles.actionButton}
                >
                  Edit
                </Button>
                <Button
                  mode="contained"
                  onPress={() => {}}
                  style={styles.actionButton}
                >
                  {generator.status === 'active' ? 'Pause' : 'Start'}
                </Button>
              </View>
            </Card.Content>
          </Card>
        ))}
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => {
          /* TODO: Navigate to create generator */
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  list: {
    flex: 1,
    padding: 16,
  },
  card: {
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  badge: {
    marginLeft: 8,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  stat: {
    marginRight: 24,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    marginLeft: 8,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});
