import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import {
  Text,
  FAB,
  List,
  Searchbar,
  ActivityIndicator,
  Portal,
  Dialog,
  Button,
  IconButton,
  useTheme,
} from 'react-native-paper';
import { router } from 'expo-router';
import { useClients } from '../../../contexts/ClientContext';
import { useCompany } from '../../../contexts/CompanyContext';

export default function ClientsScreen() {
  const theme = useTheme();
  const { company } = useCompany();
  const {
    clients,
    loading,
    error,
    searchClients,
    deleteClient,
    refreshClients,
  } = useClients();
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    await searchClients(query);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshClients();
    setRefreshing(false);
  };

  const handleClientPress = (clientId: string) => {
    router.push(`/clients/${clientId}`);
  };

  const handleDeletePress = (clientId: string) => {
    setSelectedClient(clientId);
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    if (selectedClient) {
      await deleteClient(selectedClient);
      setShowDeleteDialog(false);
      setSelectedClient(null);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshClients();
    setRefreshing(false);
  }, []);

  if (loading && !refreshing) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#ff0000" />
        <Text style={styles.loadingText}>Loading clients...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Error: {error}</Text>
        <Button
          mode="contained"
          onPress={refreshClients}
          style={styles.retryButton}
        >
          Retry
        </Button>
      </View>
    );
  }

  if (!company) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>
          Please set up your company profile first
        </Text>
        <Button
          mode="contained"
          onPress={() => router.push('/clients/company/register')}
          style={styles.retryButton}
        >
          Set Up Company
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Searchbar
        placeholder="Search clients"
        onChangeText={handleSearch}
        value={searchQuery}
        style={styles.searchBar}
      />

      <ScrollView
        style={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {clients.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No clients found</Text>
            <Button
              mode="contained"
              onPress={() => router.push('/clients/new')}
              style={styles.addButton}
            >
              Add Your First Client
            </Button>
          </View>
        ) : (
          clients.map((client) => (
            <List.Item
              key={client.id}
              title={client.name}
              description={`Phone: ${client.phone}\n${
                client.email || 'No email'
              }`}
              left={(props) => <List.Icon {...props} icon="account" color="#ff0000" />}
              onPress={() => handleClientPress(client.id)}
              right={() => (
                <View style={styles.itemActions}>
                  <IconButton
                    icon="pencil"
                    iconColor="#ff0000"
                    onPress={() => router.push(`/clients/${client.id}/edit`)}
                  />
                  <IconButton
                    icon="delete"
                    iconColor="#ff0000"
                    onPress={() => handleDeletePress(client.id)}
                  />
                </View>
              )}
            />
          ))
        )}
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => router.push('/clients/new')}
      />

      <Portal>
        <Dialog
          visible={showDeleteDialog}
          onDismiss={() => setShowDeleteDialog(false)}
        >
          <Dialog.Title>Delete Client</Dialog.Title>
          <Dialog.Content>
            <Text>Are you sure you want to delete this client?</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button textColor="#ff0000" onPress={() => setShowDeleteDialog(false)}>Cancel</Button>
            <Button textColor="#ff0000" onPress={handleDeleteConfirm}>Delete</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  searchBar: {
    margin: 16,
    backgroundColor: '#f8f8f8',
    borderWidth: 1,
    borderColor: '#ff000020',
    elevation: 2,
    shadowColor: '#ff0000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  list: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#ff0000',
  },
  listItem: {
    backgroundColor: '#f8f8f8',
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ff000020',
    elevation: 2,
    shadowColor: '#ff0000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  itemActions: {
    flexDirection: 'row',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#000',
  },
  errorText: {
    color: '#ff0000',
    marginBottom: 10,
  },
  retryButton: {
    minWidth: 120,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyStateText: {
    color: '#666',
    marginBottom: 20,
  },
  addButton: {
    minWidth: 200,
  },
});
