import React from 'react';
import { View, StyleSheet, ScrollView, Platform } from 'react-native';
import { Surface, Text, Button, useTheme, FAB } from 'react-native-paper';
import { useRouter, useFocusEffect } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BackHandler } from 'react-native';

interface CompanyCardProps {
  name: string;
  clientCount: number;
  messageCount: number;
  generatorCount: number;
  onPress: () => void;
}

const CompanyCard = ({
  name,
  clientCount,
  messageCount,
  generatorCount,
  onPress,
}: CompanyCardProps) => {
  const theme = useTheme();

  return (
    <Surface style={styles.card} elevation={2}>
      <View style={styles.cardHeader}>
        <Text variant="titleLarge">{name}</Text>
        <Button mode="contained" onPress={onPress}>
          Select
        </Button>
      </View>

      <View style={styles.metrics}>
        <View style={styles.metric}>
          <MaterialCommunityIcons
            name="account-group"
            size={24}
            color={theme.colors.primary}
          />
          <Text variant="titleMedium">{clientCount}</Text>
          <Text variant="bodySmall">Clients</Text>
        </View>
        <View style={styles.metric}>
          <MaterialCommunityIcons
            name="message-text"
            size={24}
            color={theme.colors.primary}
          />
          <Text variant="titleMedium">{messageCount}</Text>
          <Text variant="bodySmall">Messages</Text>
        </View>
        <View style={styles.metric}>
          <MaterialCommunityIcons
            name="robot"
            size={24}
            color={theme.colors.primary}
          />
          <Text variant="titleMedium">{generatorCount}</Text>
          <Text variant="bodySmall">Generators</Text>
        </View>
      </View>

      <View style={styles.quickActions}>
        <Button
          mode="outlined"
          icon="message-plus"
          onPress={() => {}}
          style={styles.actionButton}
        >
          New Message
        </Button>
        <Button
          mode="outlined"
          icon="account-plus"
          onPress={() => {}}
          style={styles.actionButton}
        >
          Add Client
        </Button>
      </View>
    </Surface>
  );
};

export default function CompanySelectScreen() {
  const router = useRouter();

  // Handle back button
  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        // Minimize app instead of navigation
        if (Platform.OS === 'android') {
          BackHandler.exitApp();
          return true;
        }
        return false;
      };

      BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () =>
        BackHandler.removeEventListener('hardwareBackPress', onBackPress);
    }, [])
  );

  // Placeholder data
  const companies = [
    {
      id: '1',
      name: 'Acme Corp',
      clientCount: 45,
      messageCount: 128,
      generatorCount: 3,
    },
    {
      id: '2',
      name: 'TechStart Inc',
      clientCount: 12,
      messageCount: 67,
      generatorCount: 1,
    },
  ];

  const handleCompanySelect = (companyId: string) => {
    router.push('/(app)/dashboard');
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scroll}>
        {companies.map((company) => (
          <CompanyCard
            key={company.id}
            name={company.name}
            clientCount={company.clientCount}
            messageCount={company.messageCount}
            generatorCount={company.generatorCount}
            onPress={() => handleCompanySelect(company.id)}
          />
        ))}
      </ScrollView>

      <FAB
        icon="plus"
        label="Add Company"
        style={styles.fab}
        onPress={() => router.push('/(app)/settings/company')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scroll: {
    flex: 1,
    padding: 16,
  },
  card: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  metrics: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  metric: {
    alignItems: 'center',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});
