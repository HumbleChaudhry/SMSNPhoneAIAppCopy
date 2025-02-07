import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { List, Divider, Button, useTheme } from 'react-native-paper';
import { useAuth } from '../../../contexts/AuthContext';
import { useRouter } from 'expo-router';

export default function SettingsScreen() {
  const theme = useTheme();
  const { signOut, user } = useAuth();
  const router = useRouter();

  return (
    <ScrollView style={styles.container}>
      <List.Section>
        <List.Subheader>Company Profile</List.Subheader>
        <List.Item
          title="Company Information"
          description="Update your company details"
          left={(props) => <List.Icon {...props} icon="domain" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        <List.Item
          title="Business Hours"
          description="Set your operating hours"
          left={(props) => <List.Icon {...props} icon="clock" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        <List.Item
          title="Service Areas"
          description="Manage your service locations"
          left={(props) => <List.Icon {...props} icon="map-marker" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
      </List.Section>

      <Divider />

      <List.Section>
        <List.Subheader>Communication</List.Subheader>
        <List.Item
          title="Test Twilio Integration"
          description="Test SMS sending capabilities"
          left={(props) => <List.Icon {...props} icon="message-text-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => router.push('/settings/twilio-test')}
        />
        <List.Item
          title="Message Templates"
          description="Manage your message templates"
          left={(props) => <List.Icon {...props} icon="message-text" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        <List.Item
          title="AI Settings"
          description="Configure AI behavior"
          left={(props) => <List.Icon {...props} icon="robot" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        <List.Item
          title="Notification Settings"
          description="Manage your notifications"
          left={(props) => <List.Icon {...props} icon="bell" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
      </List.Section>

      <Divider />

      <List.Section>
        <List.Subheader>Account</List.Subheader>
        <List.Item
          title="Profile Settings"
          description={user?.email}
          left={(props) => <List.Icon {...props} icon="account" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        <List.Item
          title="Subscription"
          description="Manage your subscription"
          left={(props) => <List.Icon {...props} icon="credit-card" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
      </List.Section>

      <View style={styles.buttonContainer}>
        <Button mode="outlined" onPress={signOut} style={styles.signOutButton}>
          Sign Out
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
  buttonContainer: {
    padding: 16,
  },
  signOutButton: {
    marginTop: 8,
  },
});
