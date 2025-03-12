import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, TextInput } from 'react-native';
import {
  Text,
  FAB,
  List,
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
import { MaterialCommunityIcons } from '@expo/vector-icons';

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
    fetchClients,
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

  useEffect(() => {
    let isMounted = true;
    
    const loadClients = async () => {
      if (clients.length === 0 && !loading) {
        await fetchClients();
      }
    };
    
    loadClients();
    
    return () => {
      isMounted = false;
    };
  }, [fetchClients, clients.length, loading]);

  if (loading && !refreshing) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#8F0B0B" />
        <Text style={styles.loadingText}>Loading clients...</Text>
      </View>
    );
  }

  if (error && !refreshing) {
    return (
      <View style={styles.centered}>
        <Text style={{ color: '#8F0B0B' }}>{error}</Text>
        <Button
          mode="contained"
          onPress={refreshClients}
          style={styles.retryButton}
          buttonColor="#8F0B0B"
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
      {/* Custom Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <MaterialCommunityIcons name="magnify" size={22} color="#8f0b0b" style={styles.searchIcon} />
          <TextInput
            placeholder="Search"
            value={searchQuery}
            onChangeText={handleSearch}
            style={styles.searchInput}
            placeholderTextColor="#666666"
          />
        </View>
      </View>

      {clients.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>
            No clients yet. Add your first client to get started.
          </Text>
          <Button
            mode="contained"
            onPress={() => router.push('/clients/new')}
            style={styles.addButton}
            buttonColor="#8f0b0b"
          >
            Add Client
          </Button>
        </View>
      ) : (
        <ScrollView
          style={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#8f0b0b"]} />
          }
        >
          {clients.map((client) => (
            <List.Item
              key={client.id}
              title={client.name}
              description={client.phone}
              left={(props) => (
                <List.Icon {...props} icon="account" color="#8f0b0b" />
              )}
              right={(props) => (
                <View style={styles.itemActions}>
                  <IconButton
                    {...props}
                    icon="message-text"
                    iconColor="#8f0b0b"
                    onPress={() => router.push(`/messages/${client.id}`)}
                  />
                  <IconButton
                    {...props}
                    icon="delete"
                    iconColor="#8f0b0b"
                    onPress={() => handleDeletePress(client.id)}
                  />
                </View>
              )}
              onPress={() => handleClientPress(client.id)}
              style={styles.listItem}
            />
          ))}
        </ScrollView>
      )}

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => router.push('/clients/new')}
        color="#FFFFFF"
      />

      <Portal>
        <Dialog visible={showDeleteDialog} onDismiss={() => setShowDeleteDialog(false)}>
          <Dialog.Title>Delete Client</Dialog.Title>
          <Dialog.Content>
            <Text>Are you sure you want to delete this client?</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowDeleteDialog(false)}>Cancel</Button>
            <Button onPress={handleDeleteConfirm}>Delete</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  searchContainer: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    borderRadius: 20,
    height: 40,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333333',
    padding: 0,
    height: 40,
  },
  list: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#8f0b0b',
  },
  listItem: {
    backgroundColor: '#f8f8f8',
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#8f0b0b20',
    elevation: 2,
    shadowColor: '#8f0b0b',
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
    color: '#8f0b0b',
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
