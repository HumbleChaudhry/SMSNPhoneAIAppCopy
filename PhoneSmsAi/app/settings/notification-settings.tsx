import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Switch, Button, IconButton, Divider, List, Portal, Dialog } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { appColors } from '../../src/theme';

interface NotificationSettings {
  newMessage: boolean;
  messageRead: boolean;
  messageReply: boolean;
  dailyDigest: boolean;
  marketingEmails: boolean;
  systemUpdates: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  desktopNotifications: boolean;
}

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  
  // Default notification settings
  const [settings, setSettings] = useState<NotificationSettings>({
    newMessage: true,
    messageRead: true,
    messageReply: true,
    dailyDigest: false,
    marketingEmails: false,
    systemUpdates: true,
    soundEnabled: true,
    vibrationEnabled: true,
    desktopNotifications: false,
  });
  
  useEffect(() => {
    // In a real app, fetch user notification preferences from database
    // For now, just using the defaults
    loadNotificationSettings();
  }, []);
  
  const loadNotificationSettings = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      
      // In a production app, you would fetch actual settings from the database
      // Example with Supabase:
      // const { data, error } = await supabase
      //   .from('user_preferences')
      //   .select('notification_settings')
      //   .eq('user_id', user.id)
      //   .single();
      
      // if (data && !error) {
      //   setSettings(data.notification_settings);
      // }
      
      // For this demo, we'll simulate a delay then use default settings
      setTimeout(() => {
        setLoading(false);
      }, 500);
    } catch (error) {
      console.error('Error loading notification settings:', error);
      setLoading(false);
    }
  };
  
  const updateNotificationSettings = async () => {
    if (!user) return;
    
    setLoading(true);
    
    try {
      // In a real app, save to database
      // Example:
      // await supabase
      //   .from('user_preferences')
      //   .upsert({
      //     user_id: user.id,
      //     notification_settings: settings,
      //     updated_at: new Date().toISOString()
      //   });
      
      // Simulate a delay for the demo
      setTimeout(() => {
        setLoading(false);
        setShowSuccess(true);
      }, 800);
    } catch (error) {
      console.error('Error saving notification settings:', error);
      setLoading(false);
    }
  };
  
  const toggleSetting = (setting: keyof NotificationSettings) => {
    setSettings(prev => ({
      ...prev,
      [setting]: !prev[setting]
    }));
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left" 
          onPress={() => router.back()}
          iconColor="#8F0B0B"
        />
        <Text variant="headlineMedium">Notification Settings</Text>
      </View>

      <View style={styles.content}>
        <List.Section>
          <List.Subheader style={styles.sectionTitle}>SMS Notifications</List.Subheader>
          <List.Item
            title="New Messages"
            description="Get notified when you receive a new message"
            left={props => <List.Icon {...props} icon="message-text" color={appColors.primary} />}
            right={() => (
              <Switch
                value={settings.newMessage}
                onValueChange={() => toggleSetting('newMessage')}
                color={appColors.primary}
              />
            )}
          />
          
          <List.Item
            title="Message Read Receipts"
            description="Get notified when your messages are read"
            left={props => <List.Icon {...props} icon="check-all" color={appColors.primary} />}
            right={() => (
              <Switch
                value={settings.messageRead}
                onValueChange={() => toggleSetting('messageRead')}
                color={appColors.primary}
              />
            )}
          />
          
          <List.Item
            title="Message Replies"
            description="Get notified when someone replies to your message"
            left={props => <List.Icon {...props} icon="reply" color={appColors.primary} />}
            right={() => (
              <Switch
                value={settings.messageReply}
                onValueChange={() => toggleSetting('messageReply')}
                color={appColors.primary}
              />
            )}
          />
        </List.Section>
        
        <Divider style={styles.divider} />
        
        <List.Section>
          <List.Subheader style={styles.sectionTitle}>Email Notifications</List.Subheader>
          <List.Item
            title="Daily Digest"
            description="Get a summary of your messages daily"
            left={props => <List.Icon {...props} icon="email" color={appColors.primary} />}
            right={() => (
              <Switch
                value={settings.dailyDigest}
                onValueChange={() => toggleSetting('dailyDigest')}
                color={appColors.primary}
              />
            )}
          />
          
          <List.Item
            title="System Updates"
            description="Notifications about system changes and updates"
            left={props => <List.Icon {...props} icon="bell-ring" color={appColors.primary} />}
            right={() => (
              <Switch
                value={settings.systemUpdates}
                onValueChange={() => toggleSetting('systemUpdates')}
                color={appColors.primary}
              />
            )}
          />
          
          <List.Item
            title="Marketing Emails"
            description="Receive information about new features and offers"
            left={props => <List.Icon {...props} icon="tag" color={appColors.primary} />}
            right={() => (
              <Switch
                value={settings.marketingEmails}
                onValueChange={() => toggleSetting('marketingEmails')}
                color={appColors.primary}
              />
            )}
          />
        </List.Section>
        
        <Divider style={styles.divider} />
        
        <List.Section>
          <List.Subheader style={styles.sectionTitle}>App Settings</List.Subheader>
          <List.Item
            title="Sound"
            description="Play sound for new notifications"
            left={props => <List.Icon {...props} icon="volume-high" color={appColors.primary} />}
            right={() => (
              <Switch
                value={settings.soundEnabled}
                onValueChange={() => toggleSetting('soundEnabled')}
                color={appColors.primary}
              />
            )}
          />
          
          <List.Item
            title="Vibration"
            description="Vibrate for new notifications"
            left={props => <List.Icon {...props} icon="vibrate" color={appColors.primary} />}
            right={() => (
              <Switch
                value={settings.vibrationEnabled}
                onValueChange={() => toggleSetting('vibrationEnabled')}
                color={appColors.primary}
              />
            )}
          />
          
          <List.Item
            title="Desktop Notifications"
            description="Show notifications on desktop"
            left={props => <List.Icon {...props} icon="desktop-mac" color={appColors.primary} />}
            right={() => (
              <Switch
                value={settings.desktopNotifications}
                onValueChange={() => toggleSetting('desktopNotifications')}
                color={appColors.primary}
              />
            )}
          />
        </List.Section>
      </View>
      
      <View style={styles.buttonContainer}>
        <Button
          mode="contained"
          onPress={updateNotificationSettings}
          style={styles.saveButton}
          loading={loading}
          disabled={loading}
        >
          Save Preferences
        </Button>
      </View>
      
      <Portal>
        <Dialog visible={showSuccess} onDismiss={() => setShowSuccess(false)}>
          <Dialog.Title>Success</Dialog.Title>
          <Dialog.Content>
            <Text>Your notification preferences have been updated!</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowSuccess(false)}>OK</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    elevation: 2,
  },
  content: {
    padding: 8,
  },
  sectionTitle: {
    color: appColors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  divider: {
    marginVertical: 8,
    backgroundColor: '#E0E0E0',
  },
  buttonContainer: {
    padding: 16,
    marginBottom: 24,
  },
  saveButton: {
    backgroundColor: appColors.primary,
  },
}); 