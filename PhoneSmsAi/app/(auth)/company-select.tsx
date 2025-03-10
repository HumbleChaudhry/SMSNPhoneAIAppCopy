import React from 'react';
import { View, StyleSheet, ScrollView, Platform } from 'react-native';
import {
  Surface,
  Text,
  Button,
  useTheme,
  FAB,
  ActivityIndicator,
} from 'react-native-paper';
import { useRouter, useFocusEffect } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BackHandler } from 'react-native';
import { useCompanyStore, type Company } from '../../src/stores/CompanyStore';
import { CompanySelectHeader } from '../../src/components/CompanySelectHeader';
import { useMessageStore } from '../../src/stores/MessageStore';
import { useClientStore } from '../../src/stores/ClientStore';
import { useGeneratorStore } from '../../src/stores/GeneratorStore';
import { useSettingsStore } from '../../src/stores/SettingsStore';

interface CompanyCardProps {
  company: Company;
  onPress: () => void;
}

const CompanyCard = ({ company, onPress }: CompanyCardProps) => {
  const theme = useTheme();
  const router = useRouter();
  const { setCompany } = useCompanyStore();

  const handlePress = async () => {
    try {
      // Set the company first
      await setCompany(company);
      
      // Pre-fetch all data after company selection
      await Promise.all([
        useMessageStore.getState().fetchMessages(100),
        useClientStore.getState().fetchClients(),
        useGeneratorStore.getState().fetchGenerators(),
        useSettingsStore.getState().fetchSettings()
      ]);
      
      // Then navigate to the app
      router.replace('/(app)');
    } catch (error) {
      console.error('Error selecting company:', error);
    }
  };

  return (
    <Surface style={styles.card} elevation={2}>
      <View style={styles.cardHeader}>
        <Text variant="titleLarge" style={styles.cardTitle}>
          {company.name}
        </Text>
        <Button 
          mode="contained" 
          onPress={onPress}
          style={styles.selectButton}
          buttonColor="#ff0000"
        >
          Select
        </Button>
      </View>

      <View style={styles.metrics}>
        <View style={styles.metric}>
          <MaterialCommunityIcons
            name="account-group"
            size={24}
            color="#ff0000"
          />
          <Text variant="titleMedium" style={styles.metricText}>
            {company.metrics?.clientCount || 0}
          </Text>
          <Text variant="bodySmall" style={styles.metricLabel}>
            Clients
          </Text>
        </View>
        <View style={styles.metric}>
          <MaterialCommunityIcons
            name="message-text"
            size={24}
            color="#ff0000"
          />
          <Text variant="titleMedium" style={styles.metricText}>
            {company.metrics?.messageCount || 0}
          </Text>
          <Text variant="bodySmall" style={styles.metricLabel}>
            Messages
          </Text>
        </View>
        <View style={styles.metric}>
          <MaterialCommunityIcons
            name="robot"
            size={24}
            color="#ff0000"
          />
          <Text variant="titleMedium" style={styles.metricText}>
            {company.metrics?.generatorCount || 0}
          </Text>
          <Text variant="bodySmall" style={styles.metricLabel}>
            Generators
          </Text>
        </View>
      </View>

      <View style={styles.quickActions}>
        <Button
          mode="outlined"
          icon="eye"
          onPress={() => handlePress()}
          style={styles.actionButton}
          textColor="#ff0000"
          buttonColor="#000"
        >
          View
        </Button>
        <Button
          mode="outlined"
          icon="message-plus"
          onPress={() => handlePress()}
          style={styles.actionButton}
          textColor="#ff0000"
          buttonColor="#000"
        >
          New
        </Button>
        <Button
          mode="outlined"
          icon="robot"
          onPress={() => handlePress()}
          style={styles.actionButton}
          textColor="#ff0000"
          buttonColor="#000"
        >
          Add
        </Button>
      </View>
    </Surface>
  );
};

export default function CompanySelectScreen() {
  const router = useRouter();
  const { companies, loading, error, fetchCompanies, setCompany } =
    useCompanyStore();

  // Fetch companies on mount
  React.useEffect(() => {
    fetchCompanies();
  }, []);

  // Handle back button
  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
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

  const handleCompanySelect = async (companyId: string) => {
    try {
      const selectedCompany = companies.find((c) => c.id === companyId);
      if (!selectedCompany) return;

      await setCompany(selectedCompany);
      // NavigationGuard will handle the redirect
    } catch (error) {
      console.error('Error selecting company:', error);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>Loading companies...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
        <Button mode="contained" onPress={fetchCompanies}>
          Retry
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CompanySelectHeader />
      <ScrollView style={styles.scroll}>
        {companies.length === 0 ? (
          <View style={styles.centered}>
            <Text>No companies found</Text>
            <Text style={styles.subText}>
              Create your first company to get started
            </Text>
          </View>
        ) : (
          companies.map((company) => (
            <CompanyCard
              key={company.id}
              company={company}
              onPress={() => handleCompanySelect(company.id)}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scroll: {
    flex: 1,
    padding: 16,
  },
  card: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 12,
    backgroundColor: '#000000',
    elevation: 2,
    borderWidth: 1,
    borderColor: '#ff000020',
    shadowColor: '#ff0000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    color: '#fff',
  },
  selectButton: {
    borderRadius: 20,
  },
  metrics: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  metric: {
    alignItems: 'center',
  },
  metricText: {
    color: '#fff',
    marginTop: 4,
    fontWeight: 'bold',
  },
  metricLabel: {
    color: '#fff',
    marginTop: 2,
    opacity: 0.7,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    minWidth: 80,
    borderColor: '#ff0000',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  loadingText: {
    color: '#000',
    marginTop: 10,
  },
  errorText: {
    color: '#ff0000',
    marginBottom: 10,
  },
  subText: {
    marginTop: 8,
    color: '#666',
  },
});
