import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Button, Menu, IconButton } from 'react-native-paper';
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

  return (
    <View style={styles.container}>
      <IconButton icon="arrow-left" onPress={handleBackToHub} />
      <Menu
        visible={visible}
        onDismiss={() => setVisible(false)}
        anchor={
          <Button
            mode="text"
            onPress={() => setVisible(true)}
            icon="chevron-down"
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
            />
          ))}
        <Menu.Item
          onPress={handleBackToHub}
          title="Manage Companies"
          leadingIcon="cog"
        />
      </Menu>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
});
