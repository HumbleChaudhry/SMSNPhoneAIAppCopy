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
import { useCompanyStore } from '../../src/stores/CompanyStore';

interface CompanyCardProps {
  name: string;
  metrics: {
    clientCount: number;
    messageCount: number;
    generatorCount: number;
  };
  onPress: () => void;
}

const CompanyCard = ({ name, metrics, onPress }: CompanyCardProps) => {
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
          <Text variant="titleMedium">{metrics.clientCount}</Text>
          <Text variant="bodySmall">Clients</Text>
        </View>
        <View style={styles.metric}>
          <MaterialCommunityIcons
            name="message-text"
            size={24}
            color={theme.colors.primary}
          />
          <Text variant="titleMedium">{metrics.messageCount}</Text>
          <Text variant="bodySmall">Messages</Text>
        </View>
        <View style={styles.metric}>
          <MaterialCommunityIcons
            name="robot"
            size={24}
            color={theme.colors.primary}
          />
          <Text variant="titleMedium">{metrics.generatorCount}</Text>
          <Text variant="bodySmall">Generators</Text>
        </View>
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

  const handleCompanySelect = (companyId: string) => {
    const selectedCompany = companies.find((c) => c.id === companyId);
    if (selectedCompany) {
      setCompany(selectedCompany);
      router.replace('/(app)/dashboard');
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
              name={company.name}
              metrics={company.metrics}
              onPress={() => handleCompanySelect(company.id)}
            />
          ))
        )}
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
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
  },
  errorText: {
    color: 'red',
    marginBottom: 10,
  },
  subText: {
    marginTop: 8,
    opacity: 0.7,
  },
});
