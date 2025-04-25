import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Linking,
  TouchableOpacity,
} from 'react-native';
import {
  Text,
  Button,
  Card,
  Chip,
  Divider,
  IconButton,
  Switch,
  TextInput,
  Snackbar,
} from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useClients } from '../../contexts/ClientContext';
import { Portal, Modal } from '@gorhom/portal';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { associateMessagesWithClient } from '../../src/utils/messageUtils';
import FloatingCallButton from '../components/call/FloatingCallButton';

export default function ClientDetailScreen() {
  const { id } = useLocalSearchParams();
  const { clients, updateClient } = useClients();
  const client = clients.find((c) => c.id === id);
  const [isAssociatingMessages, setIsAssociatingMessages] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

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

  const handleAssociateMessages = async () => {
    if (!client?.id) return;

    try {
      setIsAssociatingMessages(true);
      const updatedCount = await associateMessagesWithClient(client.id);

      setSnackbarMessage(
        `Associated ${updatedCount} messages with this client`
      );
      setSnackbarVisible(true);
    } catch (error) {
      console.error('Error associating messages:', error);
      setSnackbarMessage('Failed to associate messages');
      setSnackbarVisible(true);
    } finally {
      setIsAssociatingMessages(false);
    }
  };

  return (
    <>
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

            <Divider style={{ marginVertical: 16 }} />

            <View style={styles.centeredContent}>
              <Text style={styles.infoText}>
                If you've received messages from this client before they were
                added to your contacts, you can associate those messages with
                this client record.
              </Text>
              <Button
                mode="outlined"
                icon="message-text-outline"
                onPress={handleAssociateMessages}
                loading={isAssociatingMessages}
                style={{ marginTop: 8 }}
              >
                Associate Messages
              </Button>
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
                  When enabled, the AI assistant can schedule meetings with this
                  client
                </Text>
              </View>
              <Switch
                value={client?.allow_ai_scheduling || false}
                onValueChange={async (value) => {
                  try {
                    await updateClient(id, { allow_ai_scheduling: value });
                  } catch (error) {
                    console.error(
                      'Failed to update AI scheduling setting:',
                      error
                    );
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
                    const preferredDays =
                      client?.scheduling_preferences?.preferred_days || [];
                    setEditingPreference({
                      type: 'preferred_days',
                      title: 'Preferred Days',
                      value: preferredDays,
                    });
                  }}
                >
                  <Text>Preferred Days</Text>
                  <View style={styles.preferenceValueContainer}>
                    <Text style={styles.preferenceValue}>
                      {client?.scheduling_preferences?.preferred_days
                        ?.map((day) => {
                          const days = [
                            'Sun',
                            'Mon',
                            'Tue',
                            'Wed',
                            'Thu',
                            'Fri',
                            'Sat',
                          ];
                          return days[day];
                        })
                        .join(', ') || 'Not set'}
                    </Text>
                    <MaterialCommunityIcons
                      name="chevron-right"
                      size={20}
                      color="#666"
                    />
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
            onPress={() => router.push(`/messages/${client.id}`)}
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
                params: { clientId: client.id },
              })
            }
            style={styles.actionButton}
          >
            Manage Generators
          </Button>
        </View>

        <Snackbar
          visible={snackbarVisible}
          onDismiss={() => setSnackbarVisible(false)}
          duration={3000}
          action={{
            label: 'OK',
            onPress: () => setSnackbarVisible(false),
          }}
        >
          {snackbarMessage}
        </Snackbar>
      </ScrollView>

      {client?.phone && (
        <FloatingCallButton
          phoneNumber={client.phone}
          companyId={client.company_id}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  backButton: {
    marginRight: 8,
  },
  titleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  status: {
    marginTop: 8,
    color: '#666',
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
  },
  contactItem: {
    marginBottom: 12,
  },
  contactButton: {
    marginTop: 8,
  },
  phoneButton: {
    backgroundColor: '#8F0B0B',
  },
  emailButton: {
    backgroundColor: '#2C3E50',
  },
  address: {
    marginTop: 8,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tag: {
    margin: 4,
  },
  activityItem: {
    marginBottom: 12,
  },
  divider: {
    marginVertical: 12,
  },
  preferenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  preferenceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    marginVertical: 8,
  },
  preferenceValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  preferenceValue: {
    marginRight: 8,
    color: '#666',
  },
  actions: {
    padding: 16,
    paddingBottom: 32,
  },
  actionButton: {
    marginBottom: 16,
    backgroundColor: '#8F0B0B',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginBottom: 10,
  },
  schedulingDescription: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  centeredContent: {
    alignItems: 'center',
    padding: 8,
  },
  infoText: {
    textAlign: 'center',
    color: '#666',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
});
