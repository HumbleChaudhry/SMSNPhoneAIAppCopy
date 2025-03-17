import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Linking, TouchableOpacity } from 'react-native';
import {
  Text,
  Button,
  Card,
  Chip,
  Divider,
  IconButton,
  Switch,
  TextInput,
} from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useClients } from '../../../contexts/ClientContext';
import { Portal, Modal } from '@gorhom/portal';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

export default function ClientDetailScreen() {
  const { id } = useLocalSearchParams();
  const { clients, updateClient } = useClients();
  const client = clients.find((c) => c.id === id);

  const [editingPreference, setEditingPreference] = useState<{
    type: string;
    title: string;
    value: any;
  } | null>(null);

  if (!client) {
    return (
      <View style={styles.centered}>
        <Text style={{ color: '#8F0B0B' }}>Client not found</Text>
        <Button onPress={() => router.back()}>Go Back</Button>
      </View>
    );
  }

  const handleCall = () => {
    Linking.openURL(`tel:${client.phone}`);
  };

  const handleEmail = () => {
    if (client.email) {
      Linking.openURL(`mailto:${client.email}`);
    }
  };

  const handleEdit = () => {
    router.push(`/clients/${client.id}/edit`);
  };

  const handleBack = () => {
    router.back();
  };

  const toggleMuteNotifications = () => {
    // Implementation of toggleMuteNotifications
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left"
          onPress={handleBack}
          style={styles.backButton}
        />
        <View style={styles.titleContainer}>
          <Text variant="headlineMedium">{client.name}</Text>
          <IconButton icon="pencil" onPress={handleEdit} />
        </View>
        <Text variant="bodyLarge" style={styles.status}>
          Status: {client.status}
        </Text>
      </View>

      <Card style={styles.card}>
        <Card.Title title="Contact Information" />
        <Card.Content>
          <View style={styles.contactItem}>
            <Text variant="bodyMedium">Phone:</Text>
            <Button
              mode="contained"
              onPress={handleCall}
              style={[styles.contactButton, styles.phoneButton]}
              icon="phone"
            >
              {client.phone}
            </Button>
          </View>
          {client.email && (
            <View style={styles.contactItem}>
              <Text variant="bodyMedium">Email:</Text>
              <Button
                mode="contained"
                onPress={handleEmail}
                style={[styles.contactButton, styles.emailButton]}
                icon="email"
              >
                {client.email}
              </Button>
            </View>
          )}
          {client.address && (
            <View style={styles.contactItem}>
              <Text variant="bodyMedium">Address:</Text>
              <Text variant="bodyLarge" style={styles.address}>
                {client.address}
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>

      {client.tags && client.tags.length > 0 && (
        <Card style={styles.card}>
          <Card.Title title="Tags" />
          <Card.Content>
            <View style={styles.tags}>
              {client.tags.map((tag) => (
                <Chip key={tag} style={styles.tag}>
                  {tag}
                </Chip>
              ))}
            </View>
          </Card.Content>
        </Card>
      )}

      {client.notes && (
        <Card style={styles.card}>
          <Card.Title title="Notes" />
          <Card.Content>
            <Text variant="bodyMedium">{client.notes}</Text>
          </Card.Content>
        </Card>
      )}

      <Card style={styles.card}>
        <Card.Title title="Activity" />
        <Card.Content>
          <View style={styles.activityItem}>
            <Text variant="bodyMedium">Last Contact:</Text>
            <Text variant="bodyLarge">
              {client.last_contact
                ? new Date(client.last_contact).toLocaleDateString()
                : 'Never'}
            </Text>
          </View>
          <Divider style={styles.divider} />
          <View style={styles.activityItem}>
            <Text variant="bodyMedium">Next Contact:</Text>
            <Text variant="bodyLarge">
              {client.next_contact
                ? new Date(client.next_contact).toLocaleDateString()
                : 'Not scheduled'}
            </Text>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title="Conversation Settings" />
        <Card.Content>
          <View style={styles.preferenceRow}>
            <Text>Mute Notifications</Text>
            <Switch 
              value={client?.preferences?.muted || false} 
              onValueChange={toggleMuteNotifications}
            />
          </View>
        </Card.Content>
      </Card>
      
      <Card style={styles.card}>
        <Card.Title 
          title="Scheduling Settings" 
          right={(props) => (
            <Button
              mode="contained"
              onPress={() => router.navigate(`/schedule?clientId=${id}`)}
            >
              Schedule Meeting
            </Button>
          )}
        />
        <Card.Content>
          <View style={styles.preferenceRow}>
            <View style={{ flex: 1 }}>
              <Text>Allow AI to Schedule Meetings</Text>
              <Text style={styles.schedulingDescription}>
                When enabled, the AI assistant can schedule meetings with this client
              </Text>
            </View>
            <Switch 
              value={client?.allow_ai_scheduling || false} 
              onValueChange={async (value) => {
                try {
                  await updateClient(id, { allow_ai_scheduling: value });
                } catch (error) {
                  console.error('Failed to update AI scheduling setting:', error);
                }
              }}
            />
          </View>
          
          {client?.allow_ai_scheduling && (
            <>
              <Divider style={{ marginVertical: 12 }} />
              <Text style={styles.sectionTitle}>Scheduling Preferences</Text>
              
              <TouchableOpacity 
                style={styles.preferenceItem}
                onPress={() => {
                  const preferredDays = client?.scheduling_preferences?.preferred_days || [];
                  setEditingPreference({
                    type: 'preferred_days',
                    title: 'Preferred Days',
                    value: preferredDays
                  });
                }}
              >
                <Text>Preferred Days</Text>
                <View style={styles.preferenceValueContainer}>
                  <Text style={styles.preferenceValue}>
                    {client?.scheduling_preferences?.preferred_days?.map(day => {
                      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                      return days[day];
                    }).join(', ') || 'Not set'}
                  </Text>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#666" />
                </View>
              </TouchableOpacity>
              
              {/* Continue with other preference options */}
            </>
          )}
        </Card.Content>
      </Card>
      
      <View style={styles.actions}>
        <Button
          mode="contained"
          icon="message"
          onPress={() =>
            router.push(`/messages/${client.id}`)
          }
          style={styles.actionButton}
        >
          Send Message
        </Button>
        <Button
          mode="contained"
          icon="robot"
          onPress={() =>
            router.push({
              pathname: `/clients/${client.id}/generators`,
              params: { clientId: client.id }
            })
          }
          style={styles.actionButton}
        >
          Manage Generators
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  header: {
    padding: 20,
    backgroundColor: 'white',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  status: {
    marginTop: 4,
    opacity: 0.7,
  },
  card: {
    margin: 10,
  },
  contactItem: {
    marginBottom: 12,
  },
  contactButton: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  address: {
    marginTop: 4,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    marginRight: 8,
    marginBottom: 8,
  },
  activityItem: {
    marginVertical: 8,
  },
  divider: {
    marginVertical: 12,
  },
  actions: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 4,
    backgroundColor: '#8f0b0b',
  },
  backButton: {
    marginBottom: 8,
  },
  phoneButton: {
    backgroundColor: '#8f0b0b',
  },
  emailButton: {
    backgroundColor: '#8f0b0b',
  },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  schedulingDescription: {
    marginBottom: 8,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  preferenceItem: {
    marginBottom: 8,
  },
  preferenceValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  preferenceValue: {
    flex: 1,
  },
});
