import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, List, Switch, Button, Divider, Surface, Avatar } from 'react-native-paper';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const NOTIFICATIONS_ENABLED_KEY = 'notifications_enabled';

export default function AppSettingsScreen() {
    const { signOut, user } = useAuth();
    const router = useRouter();
    const { isDarkMode } = useTheme();
    const [notificationsEnabled, setNotificationsEnabled] = useState(false);
    
    // Load notification preference
    useEffect(() => {
      const loadNotificationPreference = async () => {
        try {
          const savedValue = await AsyncStorage.getItem(NOTIFICATIONS_ENABLED_KEY);
          if (savedValue !== null) {
            setNotificationsEnabled(savedValue === 'true');
          }
        } catch (error) {
          console.error('Failed to load notification preference:', error);
        }
      };
      
      loadNotificationPreference();
    }, []);
    
    // Handle notification toggle
    const handleNotificationsToggle = async (value: boolean) => {
      setNotificationsEnabled(value);
      try {
        await AsyncStorage.setItem(NOTIFICATIONS_ENABLED_KEY, value.toString());
      } catch (error) {
        console.error('Failed to save notification preference:', error);
      }
      
      // Navigate to notification settings if enabling
      if (value) {
        router.push('/app-settings/notifications');
      }
    };
    
    const handleBack = () => {
      router.back();
    };
  
    return (
      <Surface style={styles.container}>
        <View style={styles.header}>
          <Button 
            icon="arrow-left" 
            mode="text" 
            onPress={handleBack}
            style={styles.backButton}
            textColor="#8F0B0B"
          >
            Back
          </Button>
          <Text variant="headlineMedium" style={styles.title}>Settings</Text>
          <View style={{width: 50}} />
        </View>
        
        <View style={styles.userSection}>
          <Avatar.Text 
            size={70} 
            label={user?.email?.charAt(0).toUpperCase() || "U"} 
            style={styles.avatar}
            color="#FFFFFF"
            theme={{ colors: { primary: '#8F0B0B' } }}
          />
          <View style={styles.userInfo}>
            <Text variant="titleLarge" style={styles.userName}>{user?.email?.split('@')[0] || "User"}</Text>
            <Text variant="bodyMedium" style={styles.userEmail}>{user?.email}</Text>
          </View>
        </View>
        
        <Divider style={styles.divider} />
        
        <ScrollView style={styles.scrollContainer}>
          <List.Section>
            <List.Subheader style={styles.subheader}>ACCOUNT</List.Subheader>
            <List.Item
              title="Profile"
              description="Manage your account details"
              left={props => <List.Icon {...props} icon="account" color="#8F0B0B" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              style={styles.listItem}
              onPress={() => router.push('/app-settings/profile')}
            />
            <List.Item
              title="Subscription"
              description="Manage your Pro subscription"
              left={props => <List.Icon {...props} icon="credit-card" color="#8F0B0B" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              style={styles.listItem}
              onPress={() => router.push('/app-settings/subscription')}
            />
            <List.Item
              title="Notifications"
              description="Configure alert preferences"
              left={props => <List.Icon {...props} icon="bell" color="#8F0B0B" />}
              right={() => <Switch color="#8F0B0B" value={notificationsEnabled} onValueChange={handleNotificationsToggle} />}
              style={styles.listItem}
              onPress={() => router.push('/app-settings/notifications')}
            />
            <List.Item
              title="Privacy & Security"
              description="Control your data sharing"
              left={props => <List.Icon {...props} icon="shield-account" color="#8F0B0B" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              style={styles.listItem}
              onPress={() => router.push('/app-settings/privacy')}
            />
          </List.Section>
          
          <List.Section>
            <List.Subheader style={styles.subheader}>APPEARANCE</List.Subheader>
            <List.Item
              title="Theme"
              description="Light/Dark mode settings"
              left={props => <List.Icon {...props} icon="theme-light-dark" color="#8F0B0B" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              style={styles.listItem}
              onPress={() => router.push('/app-settings/theme')}
            />
          </List.Section>
          
          <List.Section>
            <List.Subheader style={styles.subheader}>SUPPORT</List.Subheader>
            <List.Item
              title="Help Center"
              description="FAQ and support resources"
              left={props => <List.Icon {...props} icon="help-circle" color="#8F0B0B" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              style={styles.listItem}
              onPress={() => router.push('/app-settings/help')}
            />
            <List.Item
              title="About"
              description="App version and information"
              left={props => <List.Icon {...props} icon="information" color="#8F0B0B" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              style={styles.listItem}
              onPress={() => router.push('/app-settings/about')}
            />
          </List.Section>
          
          <Button 
            mode="contained" 
            onPress={signOut}
            style={styles.signOutButton}
            icon="logout"
          >
            Sign Out
          </Button>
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
    userSection: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 20,
    },
    avatar: {
      marginRight: 16,
    },
    userInfo: {
      flex: 1,
    },
    userName: {
      fontWeight: 'bold',
      color: '#333',
    },
    userEmail: {
      color: '#666',
    },
    divider: {
      height: 1,
      marginHorizontal: 20,
    },
    scrollContainer: {
      flex: 1,
    },
    subheader: {
      color: '#8F0B0B',
      fontWeight: 'bold',
    },
    listItem: {
      paddingVertical: 8,
    },
    signOutButton: {
      margin: 20,
      marginTop: 30,
      backgroundColor: '#8F0B0B',
    },
  }); 