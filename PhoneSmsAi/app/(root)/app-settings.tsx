import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, List, Switch, Button } from 'react-native-paper';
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
          left={props => <List.Icon {...props} icon="account" color="#ff0000" />}
          titleStyle={styles.titleText}
          descriptionStyle={styles.descriptionText}
        />
        <List.Item
          title="Notifications"
          description="Configure app notifications"
          left={props => <List.Icon {...props} icon="bell" color="#ff0000" />}
          titleStyle={styles.titleText}
          descriptionStyle={styles.descriptionText}
        />
        <List.Item
          title="Privacy"
          description="Manage privacy settings"
          left={props => <List.Icon {...props} icon="shield" color="#ff0000" />}
          titleStyle={styles.titleText}
          descriptionStyle={styles.descriptionText}
        />
      </List.Section>

      <Button 
        mode="outlined" 
        onPress={signOut}
        style={styles.signOutButton}
        textColor="#ff0000"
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
    color: '#ff0000',
  },
  titleText: {
    color: '#fff',
  },
  descriptionText: {
    color: '#666',
  },
  signOutButton: {
    margin: 16,
    borderColor: '#ff0000',
    borderWidth: 2,
  },
}); 