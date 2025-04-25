import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  StatusBar,
  Text,
  Animated,
} from 'react-native';
import {
  List,
  Divider,
  Button,
  useTheme,
  IconButton,
} from 'react-native-paper';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import { useCompanyStore } from '../../src/stores/CompanyStore';
import { appColors } from '../../src/theme';
import TwilioNumberDisplay from '../components/TwilioNumberDisplay';

export default function CompanySettingsScreen() {
  const theme = useTheme();
  const { signOut, user } = useAuth();
  const router = useRouter();
  const { setCompany, company, refreshCompany } = useCompanyStore();
  const [refreshing, setRefreshing] = useState(false);

  const handleGlobalSettings = () => {
    router.push('/app-settings');
  };

  const handleBack = () => {
    Animated.timing(new Animated.Value(1), {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      router.back();
    });
  };

  const handleNumberChange = async () => {
    setRefreshing(true);
    try {
      if (company) {
        await refreshCompany(company.id);
      }
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#ffffff" barStyle="dark-content" />

      {/* Header with back button - matched with CompanyHeader */}
      <View style={styles.headerContainer}>
        <View style={styles.header}>
          <IconButton
            icon="arrow-left"
            size={24}
            iconColor="#8f0b0b"
            onPress={handleBack}
          />

          <View style={styles.titleContainer}>
            <Text style={styles.title}>Settings</Text>
          </View>

          {/* Empty IconButton for symmetry */}
          <View style={{ width: 48 }} />
        </View>
      </View>

      <ScrollView style={styles.scrollContainer}>
        {/* Twilio Number Display */}
        <View style={styles.twilioSection}>
          <TwilioNumberDisplay onNumberChange={handleNumberChange} />
        </View>

        <List.Section>
          <List.Subheader style={styles.subheader}>
            Company Settings
          </List.Subheader>
          <List.Item
            title="Company Information"
            description="Update your company details"
            left={(props) => (
              <List.Icon
                {...props}
                icon="office-building"
                color={appColors.primary}
              />
            )}
            right={(props) => (
              <List.Icon
                {...props}
                icon="chevron-right"
                color={appColors.primary}
              />
            )}
            onPress={() => router.push('/settings/company-info')}
          />
          <List.Item
            title="Team Members"
            description="Manage team members and roles"
            left={(props) => (
              <List.Icon
                {...props}
                icon="account-group"
                color={appColors.primary}
              />
            )}
            right={(props) => (
              <List.Icon
                {...props}
                icon="chevron-right"
                color={appColors.primary}
              />
            )}
            onPress={() => router.push('/settings/team-members')}
          />
          <List.Item
            title="AI Knowledge Base"
            description="Train AI with company information"
            left={(props) => (
              <List.Icon {...props} icon="brain" color={appColors.primary} />
            )}
            right={(props) => (
              <List.Icon
                {...props}
                icon="chevron-right"
                color={appColors.primary}
              />
            )}
            onPress={() => router.push('/settings/ai-knowledge')}
          />
          <List.Item
            title="Business Hours"
            description="Set your operating hours"
            left={(props) => (
              <List.Icon {...props} icon="clock" color={appColors.primary} />
            )}
            right={(props) => (
              <List.Icon
                {...props}
                icon="chevron-right"
                color={appColors.primary}
              />
            )}
            onPress={() => router.push('/settings/business-hours')}
          />
          <List.Item
            title="Service Areas"
            description="Manage your service locations"
            left={(props) => (
              <List.Icon
                {...props}
                icon="map-marker"
                color={appColors.primary}
              />
            )}
            right={(props) => (
              <List.Icon
                {...props}
                icon="chevron-right"
                color={appColors.primary}
              />
            )}
            onPress={() => router.push('/settings/service-areas')}
          />
          <List.Item
            title="Scheduling Providers"
            description="Integrate with external scheduling APIs"
            left={(props) => (
              <List.Icon
                {...props}
                icon="calendar-sync"
                color={appColors.primary}
              />
            )}
            right={(props) => (
              <List.Icon
                {...props}
                icon="chevron-right"
                color={appColors.primary}
              />
            )}
            onPress={() => router.push('/settings/scheduling')}
          />
        </List.Section>

        <Divider />

        <List.Section>
          <List.Subheader style={styles.subheader}>
            Global Settings
          </List.Subheader>
          <List.Item
            title="App Settings"
            left={(props) => (
              <List.Icon {...props} icon="cog" color={appColors.primary} />
            )}
            onPress={handleGlobalSettings}
          />
        </List.Section>

        <Divider />

        <List.Section>
          <List.Subheader>Communication</List.Subheader>
          <List.Item
            title="Test Twilio Integration"
            description="Test SMS sending capabilities"
            left={(props) => (
              <List.Icon
                {...props}
                icon="message-text-outline"
                color={appColors.primary}
              />
            )}
            right={(props) => (
              <List.Icon
                {...props}
                icon="chevron-right"
                color={appColors.primary}
              />
            )}
            onPress={() => router.push('/settings/twilio-test')}
          />
          <List.Item
            title="Message Templates"
            description="Manage your message templates"
            left={(props) => (
              <List.Icon
                {...props}
                icon="message-text"
                color={appColors.primary}
              />
            )}
            right={(props) => (
              <List.Icon
                {...props}
                icon="chevron-right"
                color={appColors.primary}
              />
            )}
          />
          <List.Item
            title="AI Settings"
            description="Configure AI behavior"
            left={(props) => (
              <List.Icon {...props} icon="robot" color={appColors.primary} />
            )}
            right={(props) => (
              <List.Icon
                {...props}
                icon="chevron-right"
                color={appColors.primary}
              />
            )}
          />
          <List.Item
            title="Notification Settings"
            description="Manage your notifications"
            left={(props) => (
              <List.Icon {...props} icon="bell" color={appColors.primary} />
            )}
            right={(props) => (
              <List.Icon
                {...props}
                icon="chevron-right"
                color={appColors.primary}
              />
            )}
            onPress={() => router.push('/settings/notification-settings')}
          />
        </List.Section>

        <View style={styles.buttonContainer}>
          <Button
            mode="outlined"
            onPress={signOut}
            style={styles.signOutButton}
            textColor={appColors.primary}
          >
            Sign Out
          </Button>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  headerContainer: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    zIndex: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  scrollContainer: {
    flex: 1,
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
    borderColor: '#8f0b0b20',
    elevation: 2,
    shadowColor: '#8f0b0b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  signOutButton: {
    margin: 16,
    borderColor: appColors.primary,
    borderWidth: 2,
  },
  subheader: {
    color: appColors.primary,
  },
  twilioSection: {
    padding: 16,
  },
});
