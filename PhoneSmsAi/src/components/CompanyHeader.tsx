import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Button, IconButton } from 'react-native-paper';
import { useRouter, usePathname } from 'expo-router';
import { useCompanyStore } from '../stores/CompanyStore';
import { useClientStore } from '../stores/ClientStore';
import { useMessageStore } from '../stores/MessageStore';
import { CompanySelector } from './CompanySelector';

export function CompanyHeader() {
  const [selectorVisible, setSelectorVisible] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { company } = useCompanyStore();

  const isInSettings = pathname.includes('/settings');

  const handleBackToHub = () => {
    // Hard reset all stores and go back directly
    useCompanyStore.setState({ company: null, loading: false });
    useClientStore.getState().clearClients();
    useMessageStore.getState().clearMessages();
    
    setTimeout(() => {
      router.navigate('/(auth)/company-select');
    }, 50);
  };

  const handleSettingsPress = () => {
    router.push('/(app)/settings');
  };

  return (
    <View style={styles.container}>
      <IconButton 
        icon="arrow-left" 
        iconColor="#ff0000"
        onPress={handleBackToHub} 
      />
      
      <View style={styles.centerContainer}>
        <Button
          mode="text"
          onPress={() => setSelectorVisible(true)}
          icon="chevron-down"
          textColor="#ff0000"
          style={styles.companyButton}
          labelStyle={styles.companyButtonText}
        >
          {company?.name || 'Select Company'}
        </Button>
      </View>

      <IconButton 
        icon="cog" 
        iconColor={isInSettings ? '#ffffff' : '#ff0000'}
        style={isInSettings ? styles.activeIcon : undefined}
        onPress={handleSettingsPress}
      />
      
      <CompanySelector 
        visible={selectorVisible}
        onDismiss={() => setSelectorVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    backgroundColor: '#000000',
    justifyContent: 'space-between',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
  },
  companyButton: {
    backgroundColor: '#000000',
  },
  companyButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  activeIcon: {
    backgroundColor: '#ff0000',
    borderRadius: 20,
  },
});
