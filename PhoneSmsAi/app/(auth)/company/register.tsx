import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import { TextInput } from 'react-native-paper';
import { router } from 'expo-router';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../contexts/AuthContext';
import { selectCompany } from '../../../src/utils/companyUtils';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

export default function CompanyRegistration() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    website: '',
    address: '',
  });
  const [activeField, setActiveField] = useState('');

  const handleRegister = async () => {
    if (!formData.name) {
      setError('Company name is required');
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('companies')
        .insert({
          name: formData.name,
          phone: formData.phone || null,
          website: formData.website || null,
          address: formData.address || null,
          owner_id: user?.id,
        })
        .select()
        .single();

      if (error) throw error;
      
      // After creating company, create a company_users record
      if (data) {
        const { error: userError } = await supabase
          .from('company_users')
          .insert({
            company_id: data.id,
            user_id: user?.id,
            role: 'owner',
          });

        if (userError) throw userError;
        
        await selectCompany(data.id);
      }
      
      router.replace('/');
    } catch (err) {
      console.error('Error registering company:', err);
      setError('Failed to register company');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !error) {
    return (
      <View style={styles.centered}>
        <MaterialIcons name="business" size={36} color="#8f0b0b" />
        <Text style={styles.centeredText}>Creating your company...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton icon="arrow-left" onPress={() => router.back()} size={24} />
        <Text style={styles.headerTitle}>New company</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.form}>
          {/* Company Name field */}
          <View style={styles.inputGroup}>
            <View style={styles.iconContainer}>
              <MaterialIcons name="business" size={24} color="#8f0b0b" />
            </View>
            <View style={styles.fieldContainer}>
              <Text style={[
                styles.fieldLabel, 
                activeField === 'name' && styles.activeFieldLabel
              ]}>
                Company name
              </Text>
              <TextInput
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                style={styles.input}
                onFocus={() => setActiveField('name')}
                onBlur={() => setActiveField('')}
                underlineColor={activeField === 'name' ? '#8f0b0b' : '#d0d0d0'}
                activeUnderlineColor="#8f0b0b"
                mode="flat"
                theme={{ colors: { primary: '#8f0b0b' } }}
              />
            </View>
          </View>

          {/* Phone field */}
          <View style={styles.inputGroup}>
            <View style={styles.iconContainer}>
              <MaterialIcons name="phone" size={24} color="#8f0b0b" />
            </View>
            <View style={styles.fieldContainer}>
              <Text style={[
                styles.fieldLabel, 
                activeField === 'phone' && styles.activeFieldLabel
              ]}>
                Phone
              </Text>
              <View style={styles.phoneContainer}>
                <TouchableOpacity style={styles.countryCode}>
                  <Text>CA +1</Text>
                  <MaterialIcons name="arrow-drop-down" size={24} color="#666" />
                </TouchableOpacity>
                <TextInput
                  value={formData.phone}
                  onChangeText={(text) => setFormData({ ...formData, phone: text })}
                  style={styles.phoneInput}
                  keyboardType="phone-pad"
                  onFocus={() => setActiveField('phone')}
                  onBlur={() => setActiveField('')}
                  underlineColor={activeField === 'phone' ? '#8f0b0b' : '#d0d0d0'}
                  activeUnderlineColor="#8f0b0b"
                  mode="flat"
                  theme={{ colors: { primary: '#8f0b0b' } }}
                />
              </View>
            </View>
          </View>

          {/* Website field */}
          <View style={styles.inputGroup}>
            <View style={styles.iconContainer}>
              <MaterialIcons name="language" size={24} color="#8f0b0b" />
            </View>
            <View style={styles.fieldContainer}>
              <Text style={[
                styles.fieldLabel, 
                activeField === 'website' && styles.activeFieldLabel
              ]}>
                Website
              </Text>
              <TextInput
                value={formData.website}
                onChangeText={(text) => setFormData({ ...formData, website: text })}
                style={styles.input}
                keyboardType="url"
                autoCapitalize="none"
                onFocus={() => setActiveField('website')}
                onBlur={() => setActiveField('')}
                underlineColor={activeField === 'website' ? '#8f0b0b' : '#d0d0d0'}
                activeUnderlineColor="#8f0b0b"
                mode="flat"
                theme={{ colors: { primary: '#8f0b0b' } }}
              />
            </View>
          </View>

          {/* Address field */}
          <View style={styles.inputGroup}>
            <View style={styles.iconContainer}>
              <MaterialIcons name="location-on" size={24} color="#8f0b0b" />
            </View>
            <View style={styles.fieldContainer}>
              <Text style={[
                styles.fieldLabel, 
                activeField === 'address' && styles.activeFieldLabel
              ]}>
                Address
              </Text>
              <TextInput
                value={formData.address}
                onChangeText={(text) => setFormData({ ...formData, address: text })}
                style={styles.input}
                multiline
                numberOfLines={3}
                onFocus={() => setActiveField('address')}
                onBlur={() => setActiveField('')}
                underlineColor={activeField === 'address' ? '#8f0b0b' : '#d0d0d0'}
                activeUnderlineColor="#8f0b0b"
                mode="flat"
                theme={{ colors: { primary: '#8f0b0b' } }}
              />
            </View>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.saveButton}
          onPress={handleRegister}
          disabled={loading}
        >
          <Text style={styles.saveButtonText}>
            {loading ? 'Creating...' : 'Save'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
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
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '500',
  },
  content: {
    flex: 1,
  },
  form: {
    padding: 0,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  iconContainer: {
    width: 40,
    paddingTop: 28, // To align with input
  },
  fieldContainer: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  activeFieldLabel: {
    color: '#8f0b0b',
  },
  input: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 4,
    fontSize: 16,
    height: 40,
  },
  phoneContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countryCode: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
    paddingVertical: 8,
    paddingHorizontal: 0,
  },
  phoneInput: {
    flex: 1,
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    fontSize: 16,
    height: 40,
  },
  errorText: {
    color: 'red',
    marginTop: 16,
    marginHorizontal: 16,
  },
  footer: {
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
  },
  saveButton: {
    backgroundColor: '#8f0b0b',
    borderRadius: 24,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '500',
    fontSize: 16,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  centeredText: {
    marginTop: 12,
    fontSize: 16,
    color: '#333',
  },
}); 