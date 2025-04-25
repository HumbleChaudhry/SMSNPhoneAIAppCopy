import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Text, IconButton, Button } from 'react-native-paper';
import { TextInput } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { useCompanyStore } from '../../src/stores/CompanyStore';
import { supabase } from '../../lib/supabase';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

export default function NewClientScreen() {
  const params = useLocalSearchParams<{ phone?: string }>();
  const { company } = useCompanyStore();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    notes: '',
    make: '',
    model: '',
    color: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeField, setActiveField] = useState('');

  useEffect(() => {
    if (params.phone) {
      setFormData((prev) => ({ ...prev, phone: params.phone || '' }));
    }
  }, [params.phone]);

  const handleSubmit = async () => {
    if (!formData.name || !formData.phone) {
      setError('Name and phone are required');
      return;
    }

    try {
      setLoading(true);

      // First, create the client
      const { data: newClient, error } = await supabase
        .from('clients')
        .insert({
          name: formData.name,
          phone: formData.phone,
          email: formData.email || null,
          notes: formData.notes || null,
          company_id: company?.id,
        })
        .select('id');

      if (error) throw error;

      // Then, update any existing messages with this phone number to set the client_id
      if (newClient && newClient[0]?.id) {
        const clientId = newClient[0].id;

        // Update outbound messages (client is recipient)
        const { error: outboundError } = await supabase
          .from('messages')
          .update({ client_id: clientId })
          .eq('company_id', company?.id)
          .eq('direction', 'outbound')
          .eq('to_number', formData.phone)
          .is('client_id', null);

        if (outboundError) {
          console.error('Error updating outbound messages:', outboundError);
        }

        // Update inbound messages (client is sender)
        const { error: inboundError } = await supabase
          .from('messages')
          .update({ client_id: clientId })
          .eq('company_id', company?.id)
          .eq('direction', 'inbound')
          .eq('from_number', formData.phone)
          .is('client_id', null);

        if (inboundError) {
          console.error('Error updating inbound messages:', inboundError);
        }

        // Also check for messages using metadata.from/to fields
        const { error: metadataFromError } = await supabase
          .from('messages')
          .update({ client_id: clientId })
          .eq('company_id', company?.id)
          .eq('direction', 'inbound')
          .eq('metadata->from', formData.phone)
          .is('client_id', null);

        if (metadataFromError) {
          console.error(
            'Error updating metadata.from messages:',
            metadataFromError
          );
        }

        const { error: metadataToError } = await supabase
          .from('messages')
          .update({ client_id: clientId })
          .eq('company_id', company?.id)
          .eq('direction', 'outbound')
          .eq('metadata->to', formData.phone)
          .is('client_id', null);

        if (metadataToError) {
          console.error(
            'Error updating metadata.to messages:',
            metadataToError
          );
        }
      }

      router.back();
    } catch (err) {
      console.error('Error creating client:', err);
      setError('Failed to create client');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton icon="arrow-left" onPress={() => router.back()} size={24} />
        <Text style={styles.headerTitle}>New client</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.form}>
          {/* Name field */}
          <View style={styles.inputGroup}>
            <View style={styles.iconContainer}>
              <MaterialIcons name="person" size={24} color="#8f0b0b" />
            </View>
            <View style={styles.fieldContainer}>
              <Text
                style={[
                  styles.fieldLabel,
                  activeField === 'name' && styles.activeFieldLabel,
                ]}
              >
                First name
              </Text>
              <TextInput
                value={formData.name}
                onChangeText={(text) =>
                  setFormData({ ...formData, name: text })
                }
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
              <Text
                style={[
                  styles.fieldLabel,
                  activeField === 'phone' && styles.activeFieldLabel,
                ]}
              >
                Phone
              </Text>
              <View style={styles.phoneContainer}>
                <TouchableOpacity style={styles.countryCode}>
                  <Text>CA +1</Text>
                  <MaterialIcons
                    name="arrow-drop-down"
                    size={24}
                    color="#666"
                  />
                </TouchableOpacity>
                <TextInput
                  value={formData.phone}
                  onChangeText={(text) =>
                    setFormData({ ...formData, phone: text })
                  }
                  style={styles.phoneInput}
                  keyboardType="phone-pad"
                  onFocus={() => setActiveField('phone')}
                  onBlur={() => setActiveField('')}
                  underlineColor={
                    activeField === 'phone' ? '#8f0b0b' : '#d0d0d0'
                  }
                  activeUnderlineColor="#8f0b0b"
                  mode="flat"
                  theme={{ colors: { primary: '#8f0b0b' } }}
                />
              </View>
            </View>
          </View>

          {/* Email field */}
          <View style={styles.inputGroup}>
            <View style={styles.iconContainer}>
              <MaterialIcons name="email" size={24} color="#8f0b0b" />
            </View>
            <View style={styles.fieldContainer}>
              <Text
                style={[
                  styles.fieldLabel,
                  activeField === 'email' && styles.activeFieldLabel,
                ]}
              >
                Email address
              </Text>
              <TextInput
                value={formData.email}
                onChangeText={(text) =>
                  setFormData({ ...formData, email: text })
                }
                style={styles.input}
                keyboardType="email-address"
                autoCapitalize="none"
                onFocus={() => setActiveField('email')}
                onBlur={() => setActiveField('')}
                underlineColor={activeField === 'email' ? '#8f0b0b' : '#d0d0d0'}
                activeUnderlineColor="#8f0b0b"
                mode="flat"
                theme={{ colors: { primary: '#8f0b0b' } }}
              />
            </View>
          </View>

          {/* Add Information section */}
          <TouchableOpacity style={styles.addInfoSection}>
            <Text style={styles.addInfoText}>Add Information</Text>
          </TouchableOpacity>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.saveButtonText}>
            {loading ? 'Saving...' : 'Save'}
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
  addInfoSection: {
    padding: 16,
    marginTop: 16,
  },
  addInfoText: {
    color: '#8f0b0b',
    fontSize: 16,
    fontWeight: '500',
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
});
