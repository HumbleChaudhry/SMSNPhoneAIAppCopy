import React from 'react';
import { View, StyleSheet, ScrollView, Linking } from 'react-native';
import { Text, Button, Surface, Divider, List, Avatar } from 'react-native-paper';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function AboutScreen() {
  const router = useRouter();
  const appVersion = Constants.expoConfig?.version || '1.0.0';

  const handleBack = () => {
    router.back();
  };

  const openWebsite = () => {
    Linking.openURL('https://yourcompany.com');
  };

  const openPrivacyPolicy = () => {
    Linking.openURL('https://yourcompany.com/privacy');
  };

  const openTermsOfService = () => {
    Linking.openURL('https://yourcompany.com/terms');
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
        <Text variant="headlineMedium" style={styles.title}>About</Text>
        <View style={{width: 50}} />
      </View>
      
      <ScrollView style={styles.scrollContainer}>
        <View style={styles.appInfoContainer}>
          <Avatar.Icon 
            size={100} 
            icon="cellphone-message"
            style={styles.appIcon}
            color="#FFFFFF"
            theme={{ colors: { primary: '#8F0B0B' } }}
          />
          <Text style={styles.appName}>ClientComm</Text>
          <Text style={styles.appVersion}>Version {appVersion}</Text>
          <Text style={styles.appDescription}>
            Your AI-powered business communication assistant
          </Text>
        </View>
        
        <Divider style={styles.divider} />
        
        <Surface style={styles.linksSection}>
          <List.Item
            title="Visit Our Website"
            left={props => <List.Icon {...props} icon="web" color="#8F0B0B" />}
            right={props => <List.Icon {...props} icon="chevron-right" />}
            onPress={openWebsite}
          />
          <Divider />
          <List.Item
            title="Privacy Policy"
            left={props => <List.Icon {...props} icon="shield-account" color="#8F0B0B" />}
            right={props => <List.Icon {...props} icon="chevron-right" />}
            onPress={openPrivacyPolicy}
          />
          <Divider />
          <List.Item
            title="Terms of Service"
            left={props => <List.Icon {...props} icon="file-document" color="#8F0B0B" />}
            right={props => <List.Icon {...props} icon="chevron-right" />}
            onPress={openTermsOfService}
          />
        </Surface>
        
        <View style={styles.creditsContainer}>
          <Text style={styles.creditsTitle}>Technologies</Text>
          <Text style={styles.creditsText}>
            React Native, Expo, Supabase, RevenueCat
          </Text>
          
          <Text style={styles.copyrightText}>
            © {new Date().getFullYear()} Your Company. All rights reserved.
          </Text>
        </View>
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
  },
  appInfoContainer: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  appIcon: {
    width: 100,
    height: 100,
    marginBottom: 16,
  },
  appName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#333',
  },
  appVersion: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
  },
  appDescription: {
    fontSize: 16,
    textAlign: 'center',
    color: '#444',
    paddingHorizontal: 20,
  },
  divider: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  linksSection: {
    marginHorizontal: 20,
    borderRadius: 10,
    marginBottom: 24,
    elevation: 2,
    overflow: 'hidden',
  },
  creditsContainer: {
    padding: 20,
    alignItems: 'center',
  },
  creditsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  creditsText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    color: '#666',
  },
  copyrightText: {
    fontSize: 14,
    color: '#888',
    marginTop: 10,
    marginBottom: 40,
  },
}); 