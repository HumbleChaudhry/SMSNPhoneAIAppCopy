import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import {
  TextInput,
  Button,
  Card,
  Text,
  Chip,
  Portal,
  Modal,
  List,
  Searchbar,
} from 'react-native-paper';
import { useClientStore } from '../../../src/stores/ClientStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMessageStore } from '../../../src/stores/MessageStore';
import { Client } from '../../../src/stores/ClientStore';

export default function MessageComposition() {
  const [message, setMessage] = useState('');
  const [selectedClients, setSelectedClients] = useState<Client[]>([]);
  const [showClientPicker, setShowClientPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { clients, fetchClients, loading } = useClientStore();
  const { sendMessage, loading: sending, error } = useMessageStore();

  useEffect(() => {
    fetchClients();
  }, []);

  const filteredClients = clients.filter(
    (client) =>
      client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client.phone.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (client.email?.toLowerCase() || '').includes(searchQuery.toLowerCase())
  );

  const handleSend = async () => {
    try {
      await sendMessage(
        message,
        selectedClients.map((c) => c.id)
      );
      router.back();
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  useEffect(() => {
    if (error) {
      alert(`Error: ${error}`);
    }
  }, [error]);

  const toggleClient = (client: Client) => {
    if (selectedClients.find((c) => c.id === client.id)) {
      setSelectedClients((prev) => prev.filter((c) => c.id !== client.id));
    } else {
      setSelectedClients((prev) => [...prev, client]);
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* Recipients Section */}
      <Card style={styles.section}>
        <Card.Content>
          <Text variant="titleMedium">Recipients</Text>
          <View style={styles.chipContainer}>
            {selectedClients.map((client) => (
              <Chip
                key={client.id}
                onClose={() => toggleClient(client)}
                style={styles.chip}
              >
                {client.name}
              </Chip>
            ))}
            <Chip
              icon="plus"
              onPress={() => setShowClientPicker(true)}
              style={styles.addChip}
            >
              Add Recipient
            </Chip>
          </View>
        </Card.Content>
      </Card>

      {/* Message Input */}
      <Card style={styles.section}>
        <Card.Content>
          <Text variant="titleMedium">Message</Text>
          <TextInput
            multiline
            numberOfLines={4}
            value={message}
            onChangeText={setMessage}
            placeholder="Type your message..."
            style={styles.messageInput}
          />
        </Card.Content>
      </Card>

      {/* Quick Templates */}
      <Card style={styles.section}>
        <Card.Content>
          <Text variant="titleMedium">Quick Templates</Text>
          <ScrollView horizontal style={styles.templateScroll}>
            <Button
              mode="outlined"
              onPress={() => setMessage('Thank you for your business!')}
              style={styles.templateButton}
            >
              Thank You
            </Button>
            <Button
              mode="outlined"
              onPress={() => setMessage('Your appointment is confirmed.')}
              style={styles.templateButton}
            >
              Confirm
            </Button>
            <Button
              mode="outlined"
              onPress={() => setMessage('How was your experience?')}
              style={styles.templateButton}
            >
              Follow Up
            </Button>
          </ScrollView>
        </Card.Content>
      </Card>

      {/* Send Button */}
      <Button
        mode="contained"
        onPress={handleSend}
        style={styles.sendButton}
        disabled={!message || selectedClients.length === 0}
      >
        Send Message
      </Button>

      {/* Improved Client Picker Modal */}
      <Portal>
        <Modal
          visible={showClientPicker}
          onDismiss={() => {
            setShowClientPicker(false);
            setSearchQuery('');
          }}
          contentContainerStyle={styles.modal}
        >
          <Searchbar
            placeholder="Search by name, phone, or email..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchBar}
            autoFocus
          />
          <ScrollView>
            {loading ? (
              <ActivityIndicator style={styles.loading} />
            ) : filteredClients.length === 0 ? (
              <Text style={styles.noResults}>No clients found</Text>
            ) : (
              filteredClients.map((client) => (
                <List.Item
                  key={client.id}
                  title={client.name}
                  description={`${client.phone}${
                    client.email ? ` • ${client.email}` : ''
                  }`}
                  left={(props) => (
                    <List.Icon
                      {...props}
                      icon={selectedClients.find((c) => c.id === client.id) ? 'checkbox-marked' : 'checkbox-blank-outline'}
                    />
                  )}
                  onPress={() => {
                    toggleClient(client);
                    setSearchQuery('');
                    setShowClientPicker(false);
                  }}
                  style={
                    selectedClients.find((c) => c.id === client.id)
                      ? styles.selectedItem
                      : undefined
                  }
                />
              ))
            )}
          </ScrollView>
        </Modal>
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  section: {
    margin: 16,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  chip: {
    marginRight: 8,
    marginBottom: 8,
  },
  addChip: {
    backgroundColor: 'transparent',
  },
  messageInput: {
    marginTop: 8,
    backgroundColor: 'white',
  },
  templateScroll: {
    marginTop: 8,
  },
  templateButton: {
    marginRight: 8,
  },
  sendButton: {
    margin: 16,
  },
  modal: {
    backgroundColor: 'white',
    margin: 20,
    padding: 20,
    borderRadius: 8,
    maxHeight: '80%',
  },
  searchBar: {
    marginBottom: 16,
  },
  loading: {
    padding: 20,
  },
  noResults: {
    textAlign: 'center',
    padding: 20,
    opacity: 0.5,
  },
  selectedItem: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
  },
});
