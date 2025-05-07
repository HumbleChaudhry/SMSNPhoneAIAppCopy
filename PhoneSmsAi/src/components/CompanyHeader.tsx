import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Text, IconButton, Menu, Divider } from 'react-native-paper';
import { useRouter, usePathname } from 'expo-router';
import { useCompanyStore } from '../stores/CompanyStore';
import { useClientStore } from '../stores/ClientStore';
import { useMessageStore } from '../stores/MessageStore';
import { CompanySelector } from './CompanySelector';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

export function CompanyHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { company } = useCompanyStore();
  const [menuVisible, setMenuVisible] = useState(false);
  const [dropdownVisible, setDropdownVisible] = useState(false);

  const handleBackToHub = async () => {
    // Clear the company from the store first
    await useCompanyStore.getState().setCompany(null);
    
    // Also clear stored company from AsyncStorage
    try {
      await AsyncStorage.removeItem('SELECTED_COMPANY');
    } catch (err) {
      console.error('Error removing company from storage:', err);
    }
    
    // Force disable loading states without affecting company switching
    useCompanyStore.setState({
      loading: false,
      companyLoading: false,
    });

    // Use the most direct navigation method available in expo-router
    router.replace('/(auth)/company/select');
  };

  const toggleMenu = () => {
    setMenuVisible(!menuVisible);
  };

  const openDropdown = () => {
    setDropdownVisible(true);
  };

  const closeDropdown = () => {
    setDropdownVisible(false);
  };

  const handleSettingsPress = () => {
    // Change this to ensure proper modal presentation
    closeDropdown();
    // Use router.push instead of navigate to ensure correct animation
    router.push({
      pathname: '/settings',
      params: { presentation: 'modal', animation: 'fade' },
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton
          icon="arrow-left"
          size={24}
          iconColor="#8F0B0B"
          onPress={handleBackToHub}
        />

        <TouchableOpacity
          style={styles.companySelector}
          onPress={toggleMenu}
          activeOpacity={0.7}
        >
          <Text style={styles.companyName} numberOfLines={1}>
            {company?.name || 'Select Company'}
          </Text>
          <MaterialIcons
            name="arrow-drop-down"
            size={20}
            color="#666"
            style={styles.arrow}
          />
        </TouchableOpacity>

        <Menu
          visible={dropdownVisible}
          onDismiss={closeDropdown}
          anchor={
            <IconButton
              icon="dots-vertical"
              size={24}
              iconColor="#8F0B0B"
              onPress={openDropdown}
            />
          }
          contentStyle={styles.menuContent}
        >
          <Menu.Item
            onPress={handleSettingsPress}
            title="Settings"
            leadingIcon="cog"
          />
          <Divider />
        </Menu>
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
  companySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  companyName: {
    marginRight: 0,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  arrow: {
    marginLeft: -2,
  },
  menuContent: {
    backgroundColor: 'white',
    borderRadius: 8,
    marginTop: 40, // Position below header
  },
});
