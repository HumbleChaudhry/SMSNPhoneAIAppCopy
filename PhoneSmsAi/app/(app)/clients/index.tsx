import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, TextInput, TouchableOpacity } from 'react-native';
import {
  Text,
  FAB,
  ActivityIndicator,
  Portal,
  Dialog,
  Button,
  IconButton,
  useTheme,
  Avatar,
  Divider,
} from 'react-native-paper';
import { router } from 'expo-router';
import { useClients } from '../../../contexts/ClientContext';
import { useCompany } from '../../../contexts/CompanyContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCallStore } from '../../../src/stores/CallStore';
import CallScreen from '../../../app/components/call/CallScreen';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
// @ts-ignore
import Papa from 'papaparse';
// @ts-ignore
import XLSX from 'xlsx';
import { supabase } from '../../../lib/supabase';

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
  const { makeCall } = useCallStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [callModalVisible, setCallModalVisible] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [hasAttemptedLoad, setHasAttemptedLoad] = useState(false);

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

  const handleCallPress = async (phoneNumber: string, clientName?: string) => {
    // Strip any non-digit characters
    const cleanNumber = phoneNumber.replace(/\D/g, '');
    if (cleanNumber.length < 10) return;

    // Format for US numbers
    const formattedNumber =
      cleanNumber.length === 10 ? `+1${cleanNumber}` : `+${cleanNumber}`;

    // Initiate call using CallStore
    const success = await makeCall(formattedNumber, undefined, company?.id);
    
    if (success) {
      setCallModalVisible(true);
    }
  };
  
  const handleDismissCallModal = () => {
    // Only hide the modal, don't end the call
    setCallModalVisible(false);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshClients();
    setRefreshing(false);
  }, []);

  const handleImportPress = () => setImportModalVisible(true);

  const handleFileImport = async () => {
    setImportError('');
    setImportSuccess('');
    setImporting(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/pdf', 'application/vnd.ms-excel', 'text/plain'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      
      if (!result.assets || result.assets.length === 0) {
        setImporting(false);
        return;
      }
      
      const file = result.assets[0];
      const { uri, name, mimeType } = file;
      
      let clients = [];
      if (name.endsWith('.csv') || name.endsWith('.txt') || mimeType === 'text/csv') {
        const fileString = await FileSystem.readAsStringAsync(uri);
        const parsed = Papa.parse(fileString, { header: true });
        clients = parsed.data;
      } else if (name.endsWith('.xlsx') || name.endsWith('.xls') || 
                mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
                mimeType === 'application/vnd.ms-excel') {
        const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
        const workbook = XLSX.read(b64, { type: 'base64' });
        const sheetName = workbook.SheetNames[0];
        clients = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
      } else if (name.endsWith('.pdf') || mimeType === 'application/pdf') {
        setImportError('PDF import is not yet supported. Please use CSV or Excel.');
        setImporting(false);
        return;
      } else {
        setImportError('Unsupported file type. Please use CSV or Excel.');
        setImporting(false);
        return;
      }
      
      // Check if we have any clients
      if (!clients || clients.length === 0) {
        setImportError('No client data found in the file.');
        setImporting(false);
        return;
      }
      
      // Validate required fields
      const requiredFields = ['name', 'phone'];
      const missingFields = requiredFields.filter(f => !Object.keys(clients[0] || {}).includes(f));
      if (missingFields.length > 0) {
        setImportError(`Missing required fields: ${missingFields.join(', ')}`);
        setImporting(false);
        return;
      }
      
      // Import clients
      let imported = 0;
      let errors = 0;
      
      for (const client of clients) {
        if (client.name && client.phone) {
          try {
            const { error } = await supabase.from('clients').insert({
              name: client.name,
              phone: client.phone,
              email: client.email || null,
              notes: client.notes || null,
              company_id: company?.id,
            });
            
            if (error) {
              console.error('Error importing client:', error);
              errors++;
            } else {
              imported++;
            }
          } catch (err) {
            console.error('Error importing client:', err);
            errors++;
          }
        }
      }
      
      if (imported > 0) {
        setImportSuccess(`Successfully imported ${imported} clients.${errors > 0 ? ` (${errors} failed)` : ''}`);
        // Refresh the client list
        refreshClients();
      } else {
        setImportError('Failed to import any clients. Check your file format and try again.');
      }
    } catch (err) {
      console.error('Import error:', err);
      setImportError('Failed to import clients. Please try again.');
    } finally {
      setImporting(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    
    const loadClients = async () => {
      // Only attempt to load clients once
      if (clients.length === 0 && !loading && !hasAttemptedLoad) {
        setHasAttemptedLoad(true);
        await refreshClients();
      }
    };
    
    loadClients();
    
    return () => {
      isMounted = false;
    };
  }, [refreshClients, clients.length, loading, hasAttemptedLoad]);

  // Add a timeout effect to prevent infinite loading
  useEffect(() => {
    // Set a timeout to clear the loading state if it's been too long
    if (loading && hasAttemptedLoad) {
      const timeout = setTimeout(() => {
        if (loading) {
          console.log('Client loading timed out - forcing completion');
          // This will break the infinite loading state
          // We can't directly access the ClientContext's internal state,
          // but by forcing a refresh on our component state,
          // we'll render the "no clients" UI instead of the loading spinner
          setHasAttemptedLoad(true);
        }
      }, 5000); // 5 second timeout
      
      return () => clearTimeout(timeout);
    }
  }, [loading, hasAttemptedLoad]);

  if (loading && !refreshing && !hasAttemptedLoad) {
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
        <View style={styles.searchRow}>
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
          <TouchableOpacity 
            style={styles.importButton}
            onPress={handleImportPress}
          >
            <MaterialCommunityIcons name="file-import" size={22} color="#8f0b0b" />
          </TouchableOpacity>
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
            <React.Fragment key={client.id}>
              <TouchableOpacity 
                style={styles.clientItem}
                onPress={() => handleClientPress(client.id)}
              >
                <TouchableOpacity
                  style={styles.avatarContainer}
                  onPress={() => handleClientPress(client.id)}
                >
                  <Avatar.Text
                    size={56}
                    label={(client.name?.substring(0, 2) || '?').toUpperCase()}
                    style={styles.avatar}
                    color="#FFFFFF"
                    theme={{
                      colors: {
                        primary: '#8f0b0b',
                      },
                    }}
                  />
                </TouchableOpacity>
                
                <View style={styles.clientContent}>
                  <Text style={styles.clientName} numberOfLines={1}>
                    {client.name}
                  </Text>
                  
                  <View style={styles.actionsContainer}>
                    <IconButton
                      icon="phone"
                      iconColor="#8f0b0b"
                      size={20}
                      onPress={() => handleCallPress(client.phone, client.name)}
                      style={styles.actionButton}
                    />
                  <IconButton
                    icon="message-text"
                    iconColor="#8f0b0b"
                      size={20}
                    onPress={() => router.push(`/messages/${client.id}`)}
                      style={styles.actionButton}
                  />
                  <IconButton
                    icon="delete"
                    iconColor="#8f0b0b"
                      size={20}
                    onPress={() => handleDeletePress(client.id)}
                      style={styles.actionButton}
                  />
                  </View>
                </View>
              </TouchableOpacity>
              <Divider style={styles.divider} />
            </React.Fragment>
          ))}
        </ScrollView>
      )}

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => router.push('/clients/new')}
        color="#FFFFFF"
      />

      {/* Call Modal */}
      <Portal>
        <CallScreen 
          visible={callModalVisible}
          onDismiss={handleDismissCallModal}
          fromNumber={(company as any)?.twilio_phone_number || company?.phone || ''}
        />
      </Portal>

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

      <Portal>
        <Dialog visible={importModalVisible} onDismiss={() => setImportModalVisible(false)}>
          <Dialog.Title>Import Clients</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogText}>
              Upload a file containing client data. The file must include at least 'name' and 'phone' columns.
            </Text>
            <Text style={styles.dialogSubtext}>
              Supported formats: CSV, Excel (.xlsx, .xls)
            </Text>
            {importError ? <Text style={styles.errorText}>{importError}</Text> : null}
            {importSuccess ? <Text style={styles.successText}>{importSuccess}</Text> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setImportModalVisible(false)}>Cancel</Button>
            <Button 
              onPress={handleFileImport} 
              loading={importing} 
              disabled={importing}
              buttonColor="#8f0b0b"
              textColor="white"
            >
              {importing ? 'Importing...' : 'Select File'}
            </Button>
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
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    borderRadius: 20,
    height: 40,
    paddingHorizontal: 12,
    flex: 1,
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
  importButton: {
    marginLeft: 8,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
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
  clientItem: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#FFFFFF',
  },
  avatarContainer: {
    marginRight: 12,
  },
  avatar: {
    backgroundColor: '#8f0b0b',
  },
  clientContent: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clientName: {
    fontSize: 20,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    margin: 0,
    padding: 0,
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginLeft: 74,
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
    color: '#F44336',
    marginTop: 12,
    fontSize: 16,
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
  dialogText: {
    marginBottom: 12,
    fontSize: 16,
    lineHeight: 22,
  },
  dialogSubtext: {
    marginBottom: 16,
    fontSize: 14,
    color: '#666',
  },
  successText: {
    color: '#4CAF50',
    marginTop: 12,
    fontSize: 16,
  },
});
