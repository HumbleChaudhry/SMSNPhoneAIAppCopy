import React from 'react';
import { View, StyleSheet } from 'react-native';
import { IconButton, Button } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useCompanyStore } from '../stores/CompanyStore';
import { useMessageStore } from '../stores/MessageStore';
import { useClientStore } from '../stores/ClientStore';
import { useGeneratorStore } from '../stores/GeneratorStore';
import { useSettingsStore } from '../stores/SettingsStore';

export function CompanySelectHeader() {
  const router = useRouter();
  const { companies, currentCompany, setCompany } = useCompanyStore();

  const handleCompanySelect = async () => {
    try {
      if (!currentCompany) return;
      
      await Promise.all([
        useMessageStore.getState().fetchMessages(100),
        useClientStore.getState().fetchClients(),
        useGeneratorStore.getState().fetchGenerators(),
        useSettingsStore.getState().fetchSettings()
      ]);
      
      router.replace('/(app)');
    } catch (error) {
      console.error('Error selecting company:', error);
    }
  };

  return (
    <View style={styles.container}>
      <IconButton 
        icon="account" 
        iconColor="#ff0000"
        onPress={() => router.push('/(auth)/app-settings')}
      />
      
      <View style={styles.centerContainer}>
        <Button
          mode="text"
          textColor="#ff0000"
          style={styles.titleButton}
          labelStyle={styles.titleText}
          onPress={handleCompanySelect}
        >
          Company Hub
        </Button>
      </View>

      <Button
        mode="contained"
        onPress={() => router.push('/(auth)/company/register')}
        style={styles.addButton}
        labelStyle={styles.addButtonLabel}
      >
        Add Company
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    backgroundColor: '#000000',
    height: 60,
    justifyContent: 'space-between',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
  },
  titleButton: {
    backgroundColor: '#000000',
  },
  titleText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  addButton: {
    backgroundColor: '#ff0000',
    borderRadius: 20,
    marginRight: 8,
  },
  addButtonLabel: {
    fontSize: 14,
    color: '#ffffff',
  },
}); 