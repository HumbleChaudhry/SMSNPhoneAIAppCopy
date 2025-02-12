import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Button, Menu, IconButton, useTheme } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useCompanyStore } from '../stores/CompanyStore';

export function CompanyHeader() {
  const [visible, setVisible] = useState(false);
  const router = useRouter();
  const { company, companies, setCompany } = useCompanyStore();

  const handleCompanyChange = (companyId: string) => {
    const newCompany = companies.find((c) => c.id === companyId);
    if (newCompany) {
      setCompany(newCompany);
      setVisible(false);
    }
  };

  const handleBackToHub = () => {
    setCompany(null);
    router.replace('/company-select');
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
        <Menu
          visible={visible}
          onDismiss={() => setVisible(false)}
          contentStyle={styles.menuContent}
          anchor={
            <Button
              mode="text"
              onPress={() => setVisible(true)}
              icon="chevron-down"
              textColor="#ff0000"
              style={styles.companyButton}
              labelStyle={styles.companyButtonText}
            >
              {company?.name || 'Select Company'}
            </Button>
          }
        >
          {companies
            .filter((c) => c.status === 'active')
            .map((c) => (
              <Menu.Item
                key={c.id}
                onPress={() => handleCompanyChange(c.id)}
                title={c.name}
                leadingIcon={c.id === company?.id ? 'check' : undefined}
                titleStyle={styles.menuItemText}
              />
            ))}
          <Menu.Item
            onPress={handleBackToHub}
            title="Manage Companies"
            leadingIcon="cog"
            titleStyle={styles.menuItemText}
          />
        </Menu>
      </View>

      <IconButton 
        icon="cog" 
        iconColor="#ff0000"
        onPress={handleSettingsPress}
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
  menuContent: {
    backgroundColor: '#000000',
  },
  menuItemText: {
    color: '#ff0000',
  },
});
