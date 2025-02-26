import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { List, Divider, Button, useTheme } from 'react-native-paper';
import { useAuth } from '../../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import { useCompanyStore } from '../../../src/stores/CompanyStore';

export default function CompanySettingsScreen() {
  const theme = useTheme();
  const { signOut, user } = useAuth();
  const router = useRouter();
  const { setCompany } = useCompanyStore();

  const handleGlobalSettings = () => {
    setCompany(null);
    router.replace('/(auth)/app-settings');
  };

  return (
    <ScrollView style={styles.container}>
      <List.Section>
        <List.Subheader style={styles.subheader}>Company Settings</List.Subheader>
        <List.Item
          title="Company Information"
          description="Update your company details"
          left={(props) => <List.Icon {...props} icon="domain" color="#ff0000" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" color="#ff0000" />}
          onPress={() => router.push('/settings/company-info')}
        />
        <List.Item
          title="AI Knowledge Base"
          description="Train AI with company information"
          left={(props) => <List.Icon {...props} icon="brain" color="#ff0000" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" color="#ff0000" />}
          onPress={() => router.push('/settings/ai-knowledge')}
        />
        <List.Item
          title="Business Hours"
          description="Set your operating hours"
          left={(props) => <List.Icon {...props} icon="clock" color="#ff0000" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" color="#ff0000" />}
          onPress={() => router.push('/settings/business-hours')}
        />
        <List.Item
          title="Service Areas"
          description="Manage your service locations"
          left={(props) => <List.Icon {...props} icon="map-marker" color="#ff0000" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" color="#ff0000" />}
          onPress={() => router.push('/settings/service-areas')}
        />
      </List.Section>

      <Divider />

      <List.Section>
        <List.Subheader style={styles.subheader}>Global Settings</List.Subheader>
        <List.Item
          title="App Settings"
          left={props => <List.Icon {...props} icon="cog" color="#ff0000" />}
          onPress={handleGlobalSettings}
        />
      </List.Section>

      <Divider />

      <List.Section>
        <List.Subheader>Communication</List.Subheader>
        <List.Item
          title="Test Twilio Integration"
          description="Test SMS sending capabilities"
          left={(props) => <List.Icon {...props} icon="message-text-outline" color="#ff0000" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" color="#ff0000" />}
          onPress={() => router.push('/settings/twilio-test')}
        />
        <List.Item
          title="Message Templates"
          description="Manage your message templates"
          left={(props) => <List.Icon {...props} icon="message-text" color="#ff0000" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" color="#ff0000" />}
        />
        <List.Item
          title="AI Settings"
          description="Configure AI behavior"
          left={(props) => <List.Icon {...props} icon="robot" color="#ff0000" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" color="#ff0000" />}
        />
        <List.Item
          title="Notification Settings"
          description="Manage your notifications"
          left={(props) => <List.Icon {...props} icon="bell" color="#ff0000" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" color="#ff0000" />}
        />
      </List.Section>

      <Divider />

      <List.Section>
        <List.Subheader>Account</List.Subheader>
        <List.Item
          title="Profile Settings"
          description={user?.email}
          left={(props) => <List.Icon {...props} icon="account" color="#ff0000" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" color="#ff0000" />}
        />
        <List.Item
          title="Subscription"
          description="Manage your subscription"
          left={(props) => <List.Icon {...props} icon="credit-card" color="#ff0000" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" color="#ff0000" />}
        />
      </List.Section>

      <View style={styles.buttonContainer}>
        <Button 
          mode="outlined" 
          onPress={signOut} 
          style={styles.signOutButton}
          textColor="#ff0000"
        >
          Sign Out
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  buttonContainer: {
    padding: 16,
  },
  listItem: {
    backgroundColor: '#f8f8f8',
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ff000020',
    elevation: 2,
    shadowColor: '#ff0000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  signOutButton: {
    margin: 16,
    borderColor: '#ff0000',
    borderWidth: 2,
  },
  subheader: {
    color: '#ff0000',
  },
});
