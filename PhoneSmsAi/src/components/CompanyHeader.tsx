import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import { useRouter, usePathname } from 'expo-router';
import { useCompanyStore } from '../stores/CompanyStore';
import { useClientStore } from '../stores/ClientStore';
import { useMessageStore } from '../stores/MessageStore';
import { CompanySelector } from './CompanySelector';

export function CompanyHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { company } = useCompanyStore();
  const [menuVisible, setMenuVisible] = useState(false);
  
  const isInSettings = pathname.includes('/settings');
  
  const handleBackToHub = () => {
    // Force disable ALL loading states before navigation
    useCompanyStore.setState({ 
      loading: false,
      companiesLoading: false  // Add this to explicitly disable companies loading
    });
    
    // Use the most direct navigation method available in expo-router
    router.replace('/(auth)/company-select');
  };
  
  const toggleMenu = () => {
    setMenuVisible(!menuVisible);
  };
  
  const navigateSettings = () => {
    router.push('/(app)/settings');
  };
  
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton
          icon="arrow-left"
          size={24}
          iconColor="#ff0000" 
          onPress={handleBackToHub}
        />
        
        <TouchableOpacity 
          style={styles.titleContainer}
          onPress={toggleMenu}
        >
          <Text style={styles.title}>
            {company?.name || 'Select Company'}
          </Text>
          <IconButton
            icon="chevron-down"
            size={20}
            iconColor="#ff0000"
          />
        </TouchableOpacity>
        
        <IconButton
          icon="cog"
          size={24}
          iconColor={isInSettings ? '#ffffff' : '#ff0000'}
          style={isInSettings ? styles.activeIcon : undefined}
          onPress={navigateSettings}
        />
      </View>
      
      <CompanySelector
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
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
  activeIcon: {
    backgroundColor: '#ff0000',
    borderRadius: 20,
  },
});
