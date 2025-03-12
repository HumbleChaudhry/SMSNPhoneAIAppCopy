import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, List, Switch, Button, IconButton } from 'react-native-paper';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';

export default function AppSettingsScreen() {  // Make sure to export default
  const { signOut } = useAuth();
  const router = useRouter();

  return (
    <ScrollView style={styles.container}>
      <List.Section>
        <List.Subheader style={styles.subheader}>Account Settings</List.Subheader>
        <List.Item
          title="Profile"
          description="Manage your account details"
          left={props => <List.Icon {...props} icon="account" color="#8F0B0B" />}
          titleStyle={styles.titleText}
          descriptionStyle={styles.descriptionText}
        />
        <List.Item
          title="Notifications"
          description="Configure app notifications"
          left={props => <List.Icon {...props} icon="bell" color="#8F0B0B" />}
          titleStyle={styles.titleText}
          descriptionStyle={styles.descriptionText}
        />
        <List.Item
          title="Privacy"
          description="Manage privacy settings"
          left={props => <List.Icon {...props} icon="shield" color="#8F0B0B" />}
          titleStyle={styles.titleText}
          descriptionStyle={styles.descriptionText}
        />
      </List.Section>

      <Button 
        mode="contained" 
        onPress={signOut}
        style={{ backgroundColor: '#8F0B0B', marginTop: 20 }}
      >
        Sign Out
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  subheader: {
    color: '#8F0B0B',
  },
  titleText: {
    color: '#fff',
  },
  descriptionText: {
    color: '#666',
  },
  signOutButton: {
    margin: 16,
    borderColor: '#8f0b0b',
    borderWidth: 2,
  },
}); 