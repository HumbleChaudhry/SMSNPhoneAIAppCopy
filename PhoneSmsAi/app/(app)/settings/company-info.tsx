import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput, Button, IconButton, Portal, Dialog } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { supabase } from '../../../lib/supabase';

export default function CompanyInfoScreen() {
  const router = useRouter();
  const company = useCompanyStore((state) => state.company);
  const [formData, setFormData] = useState({
    name: company?.name || '',
    phone: company?.phone || '',
    email: company?.email || '',
    address: company?.address || '',
    business_hours: company?.business_hours || '',
    service_areas: company?.service_areas || [],
  });
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('companies')
        .update({
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          address: formData.address,
          business_hours: formData.business_hours,
          service_areas: formData.service_areas
        })
        .eq('id', company?.id);

      if (error) throw error;

      // Update local state
      setCompany({
        ...company!,
        ...formData
      });

      setShowSuccess(true);
    } catch (err) {
      console.error('Error updating company:', err);
      setError('Failed to update company info');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left" 
          onPress={() => router.back()}
          iconColor="#ff0000"
        />
        <Text variant="headlineMedium">Company Information</Text>
      </View>

      <View style={styles.content}>
        <TextInput
          label="Company Name"
          value={formData.name}
          onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
          style={styles.input}
          mode="outlined"
        />

        <TextInput
          label="Phone Number"
          value={formData.phone}
          onChangeText={(text) => setFormData(prev => ({ ...prev, phone: text }))}
          style={styles.input}
          mode="outlined"
          keyboardType="phone-pad"
        />

        <TextInput
          label="Email"
          value={formData.email}
          onChangeText={(text) => setFormData(prev => ({ ...prev, email: text }))}
          style={styles.input}
          mode="outlined"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          label="Address"
          value={formData.address}
          onChangeText={(text) => setFormData(prev => ({ ...prev, address: text }))}
          style={styles.input}
          mode="outlined"
          multiline
          numberOfLines={3}
        />

        <TextInput
          label="Business Hours"
          value={formData.business_hours}
          onChangeText={(text) => setFormData(prev => ({ ...prev, business_hours: text }))}
          style={styles.input}
          mode="outlined"
        />

        <TextInput
          label="Service Areas"
          value={formData.service_areas.join(', ')}
          onChangeText={(text) => setFormData(prev => ({ ...prev, service_areas: text.split(',').map(area => area.trim()) }))}
          style={styles.input}
          mode="outlined"
          multiline
          numberOfLines={3}
        />

        <Button
          mode="contained"
          onPress={handleSave}
          style={styles.saveButton}
          loading={loading}
          disabled={loading}
        >
          Save Changes
        </Button>
      </View>

      <Portal>
        <Dialog visible={showSuccess} onDismiss={() => setShowSuccess(false)}>
          <Dialog.Title>Success</Dialog.Title>
          <Dialog.Content>
            <Text>Company information updated successfully!</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowSuccess(false)}>OK</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    elevation: 2,
  },
  content: {
    padding: 16,
  },
  input: {
    marginBottom: 16,
  },
  saveButton: {
    marginTop: 24,
    backgroundColor: '#ff0000',
  },
}); 