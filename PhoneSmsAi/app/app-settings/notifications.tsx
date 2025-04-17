import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Platform, Linking } from 'react-native';
import { Text, Button, Surface, Switch, List, Divider } from 'react-native-paper';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

// Storage keys for notification preferences
const NOTIFICATIONS_ENABLED_KEY = 'notifications_enabled';
const MESSAGE_NOTIFICATIONS_KEY = 'message_notifications';
const REMINDER_NOTIFICATIONS_KEY = 'reminder_notifications';
const MARKETING_NOTIFICATIONS_KEY = 'marketing_notifications';

export default function NotificationsScreen() {
  const router = useRouter();
  const [permissionStatus, setPermissionStatus] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');
  
  // Notification settings
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [messageNotifications, setMessageNotifications] = useState(true);
  const [reminderNotifications, setReminderNotifications] = useState(true);
  const [marketingNotifications, setMarketingNotifications] = useState(false);

  // Check notification permissions and load stored preferences on mount
  useEffect(() => {
    const initialize = async () => {
      try {
        // Check current notification permissions
        const { status } = await Notifications.getPermissionsAsync();
        setPermissionStatus(status as 'granted' | 'denied' | 'undetermined');
        
        // Load saved preferences
        const savedNotificationsEnabled = await AsyncStorage.getItem(NOTIFICATIONS_ENABLED_KEY);
        if (savedNotificationsEnabled !== null) {
          setNotificationsEnabled(savedNotificationsEnabled === 'true');
        }
        
        const savedMessageNotifications = await AsyncStorage.getItem(MESSAGE_NOTIFICATIONS_KEY);
        if (savedMessageNotifications !== null) {
          setMessageNotifications(savedMessageNotifications === 'true');
        }
        
        const savedReminderNotifications = await AsyncStorage.getItem(REMINDER_NOTIFICATIONS_KEY);
        if (savedReminderNotifications !== null) {
          setReminderNotifications(savedReminderNotifications === 'true');
        }
        
        const savedMarketingNotifications = await AsyncStorage.getItem(MARKETING_NOTIFICATIONS_KEY);
        if (savedMarketingNotifications !== null) {
          setMarketingNotifications(savedMarketingNotifications === 'true');
        }
      } catch (error) {
        console.error('Error loading notification preferences:', error);
      }
    };
    
    initialize();
  }, []);
  
  // Save preferences
  const savePreference = async (key: string, value: boolean) => {
    try {
      await AsyncStorage.setItem(key, value.toString());
    } catch (error) {
      console.error(`Failed to save ${key} preference:`, error);
    }
  };
  
  // Request permissions if not already granted
  const requestPermissions = async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      setPermissionStatus(status as 'granted' | 'denied' | 'undetermined');
      
      // If granted, enable notifications
      if (status === 'granted') {
        setNotificationsEnabled(true);
        savePreference(NOTIFICATIONS_ENABLED_KEY, true);
      }
    } catch (error) {
      console.error('Error requesting notification permissions:', error);
    }
  };
  
  // Handle toggling main notifications switch
  const handleNotificationsToggle = async (value: boolean) => {
    if (value && permissionStatus !== 'granted') {
      // Request permissions if trying to enable notifications
      await requestPermissions();
    } else {
      setNotificationsEnabled(value);
      savePreference(NOTIFICATIONS_ENABLED_KEY, value);
    }
  };
  
  // Handle toggle for specific notification types
  const handleMessageNotificationsToggle = (value: boolean) => {
    setMessageNotifications(value);
    savePreference(MESSAGE_NOTIFICATIONS_KEY, value);
  };
  
  const handleReminderNotificationsToggle = (value: boolean) => {
    setReminderNotifications(value);
    savePreference(REMINDER_NOTIFICATIONS_KEY, value);
  };
  
  const handleMarketingNotificationsToggle = (value: boolean) => {
    setMarketingNotifications(value);
    savePreference(MARKETING_NOTIFICATIONS_KEY, value);
  };

  return (
    <Surface style={styles.container}>
      <View style={styles.header}>
        <Button 
          icon="arrow-left" 
          mode="text" 
          onPress={() => router.back()}
          style={styles.backButton}
          textColor="#8F0B0B"
        >
          Back
        </Button>
        <Text variant="headlineMedium" style={styles.title}>Notifications</Text>
        <View style={{width: 50}} />
      </View>
      
      <ScrollView style={styles.scrollContainer}>
        <Surface style={styles.mainToggleContainer}>
          <List.Item
            title="Enable Notifications"
            description={
              permissionStatus === 'granted' 
                ? "Allow this app to send you notifications" 
                : "Permission required to enable notifications"
            }
            left={props => <List.Icon {...props} icon="bell" color="#8F0B0B" />}
            right={() => <Switch 
              value={notificationsEnabled && permissionStatus === 'granted'} 
              onValueChange={handleNotificationsToggle} 
              color="#8F0B0B" 
            />}
          />
          
          {permissionStatus !== 'granted' && (
            <View style={styles.permissionWarning}>
              <Text style={styles.permissionWarningText}>
                {permissionStatus === 'denied' 
                  ? "Notifications are currently disabled in your device settings. Enable them in your device settings to receive notifications."
                  : "Allow notifications permission to receive updates"
                }
              </Text>
              {permissionStatus === 'denied' && Platform.OS === 'ios' && (
                <Button 
                  mode="outlined" 
                  onPress={() => Linking.openSettings()}
                  style={styles.settingsButton}
                >
                  Open Settings
                </Button>
              )}
            </View>
          )}
        </Surface>
        
        {(notificationsEnabled && permissionStatus === 'granted') && (
          <List.Section>
            <List.Subheader style={styles.subheader}>NOTIFICATION TYPES</List.Subheader>
            <Surface style={styles.settingsGroup}>
              <List.Item
                title="Messages"
                description="Notifications for new messages"
                left={props => <List.Icon {...props} icon="message-text" color="#8F0B0B" />}
                right={() => <Switch 
                  value={messageNotifications} 
                  onValueChange={handleMessageNotificationsToggle} 
                  color="#8F0B0B" 
                />}
              />
              <Divider />
              <List.Item
                title="Reminders"
                description="Notifications for upcoming events and tasks"
                left={props => <List.Icon {...props} icon="calendar-clock" color="#8F0B0B" />}
                right={() => <Switch 
                  value={reminderNotifications} 
                  onValueChange={handleReminderNotificationsToggle} 
                  color="#8F0B0B" 
                />}
              />
              <Divider />
              <List.Item
                title="Marketing"
                description="Promotions and new features"
                left={props => <List.Icon {...props} icon="bullhorn" color="#8F0B0B" />}
                right={() => <Switch 
                  value={marketingNotifications} 
                  onValueChange={handleMarketingNotificationsToggle} 
                  color="#8F0B0B" 
                />}
              />
            </Surface>
          </List.Section>
        )}
        
        <Text style={styles.note}>
          Changes to notification settings are saved automatically.
        </Text>
      </ScrollView>
    </Surface>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  title: {
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  backButton: {
    marginLeft: -8,
  },
  scrollContainer: {
    flex: 1,
    padding: 16,
  },
  mainToggleContainer: {
    borderRadius: 10,
    marginBottom: 20,
    elevation: 2,
    overflow: 'hidden',
  },
  permissionWarning: {
    padding: 16,
    backgroundColor: '#FFF8E1',
  },
  permissionWarningText: {
    color: '#FF8F00',
    fontSize: 14,
    marginBottom: 8,
  },
  settingsButton: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  subheader: {
    color: '#8F0B0B',
    fontWeight: 'bold',
  },
  settingsGroup: {
    borderRadius: 10,
    marginBottom: 20,
    elevation: 2,
    overflow: 'hidden',
  },
  note: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 20,
    textAlign: 'center',
  },
}); 