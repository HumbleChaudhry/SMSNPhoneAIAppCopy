import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import { TextInput } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { supabase } from '../../../../lib/supabase';
import { useCompanyStore } from '../../../../src/stores/CompanyStore';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useClients } from '../../../../contexts/ClientContext';

export default function EditClientScreen() {
  const { id } = useLocalSearchParams();
  const { company } = useCompanyStore();
  const { updateClient } = useClients();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [contextError, setContextError] = useState('');
  const [activeField, setActiveField] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    notes: '',
    make: '',
    model: '',
    color: '',
  });
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');

  useEffect(() => {
    fetchClient();
  }, [id]);

  const fetchClient = async () => {
    try {
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      
      if (data) {
        setFormData({
          name: data.name || '',
          phone: data.phone || '',
          email: data.email || '',
          notes: data.notes || '',
          make: data.car?.make || '',
          model: data.car?.model || '',
          color: data.car?.color || '',
        });
        setTags(data.tags || []);
      }
    } catch (err) {
      console.error('Error fetching client:', err);
      setError('Failed to load client data');
    }
  };

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag));
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.phone) {
      setError('Name and phone are required');
      return;
    }

    try {
      setLoading(true);
      
      const updates = {
        name: formData.name,
        phone: formData.phone,
        email: formData.email || null,
        notes: formData.notes || null,
        tags: tags,
        car: {
          make: formData.make || null,
          model: formData.model || null,
          color: formData.color || null,
        },
      };

      const { error } = await supabase
        .from('clients')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      
      // Update local context
      try {
        updateClient(id as string, updates);
      } catch (err) {
        setContextError('Updated in database but failed to refresh app data');
      }
      
      router.back();
    } catch (err) {
      console.error('Error updating client:', err);
      setError('Failed to update client');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton icon="arrow-left" onPress={() => router.back()} size={24} />
        <Text style={styles.headerTitle}>Edit client</Text>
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
              <Text style={[
                styles.fieldLabel, 
                activeField === 'name' && styles.activeFieldLabel
              ]}>
                Name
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

          {/* Email field */}
          <View style={styles.inputGroup}>
            <View style={styles.iconContainer}>
              <MaterialIcons name="email" size={24} color="#8f0b0b" />
            </View>
            <View style={styles.fieldContainer}>
              <Text style={[
                styles.fieldLabel, 
                activeField === 'email' && styles.activeFieldLabel
              ]}>
                Email address
              </Text>
              <TextInput
                value={formData.email}
                onChangeText={(text) => setFormData({ ...formData, email: text })}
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

          {/* Notes field */}
          <View style={styles.inputGroup}>
            <View style={styles.iconContainer}>
              <MaterialIcons name="note" size={24} color="#8f0b0b" />
            </View>
            <View style={styles.fieldContainer}>
              <Text style={[
                styles.fieldLabel, 
                activeField === 'notes' && styles.activeFieldLabel
              ]}>
                Notes
              </Text>
              <TextInput
                value={formData.notes}
                onChangeText={(text) => setFormData({ ...formData, notes: text })}
                style={styles.input}
                multiline
                numberOfLines={3}
                onFocus={() => setActiveField('notes')}
                onBlur={() => setActiveField('')}
                underlineColor={activeField === 'notes' ? '#8f0b0b' : '#d0d0d0'}
                activeUnderlineColor="#8f0b0b"
                mode="flat"
                theme={{ colors: { primary: '#8f0b0b' } }}
              />
            </View>
          </View>

          {/* Tags section */}
          <View style={styles.inputGroup}>
            <View style={styles.iconContainer}>
              <MaterialIcons name="local-offer" size={24} color="#8f0b0b" />
            </View>
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>Tags</Text>
              <View style={styles.tagsInputContainer}>
                <TextInput
                  value={newTag}
                  onChangeText={setNewTag}
                  placeholder="Add a tag"
                  style={styles.tagInput}
                  onFocus={() => setActiveField('tags')}
                  onBlur={() => setActiveField('')}
                  underlineColor={activeField === 'tags' ? '#8f0b0b' : '#d0d0d0'}
                  activeUnderlineColor="#8f0b0b"
                  mode="flat"
                  theme={{ colors: { primary: '#8f0b0b' } }}
                  right={
                    <TextInput.Icon 
                      icon="plus" 
                      onPress={handleAddTag}
                      color="#8f0b0b"
                    />
                  }
                />
              </View>
              <View style={styles.tagsList}>
                {tags.map((tag, index) => (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.tag}
                    onPress={() => handleRemoveTag(tag)}
                  >
                    <Text style={styles.tagText}>{tag}</Text>
                    <MaterialIcons name="close" size={16} color="#666" />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* Car Information section */}
          <TouchableOpacity style={styles.addInfoSection}>
            <Text style={styles.addInfoText}>Car Information</Text>
          </TouchableOpacity>

          {/* Car Make */}
          <View style={styles.inputGroup}>
            <View style={styles.iconContainer}>
              <MaterialIcons name="directions-car" size={24} color="#8f0b0b" />
            </View>
            <View style={styles.fieldContainer}>
              <Text style={[
                styles.fieldLabel, 
                activeField === 'make' && styles.activeFieldLabel
              ]}>
                Make
              </Text>
              <TextInput
                value={formData.make}
                onChangeText={(text) => setFormData({ ...formData, make: text })}
                style={styles.input}
                onFocus={() => setActiveField('make')}
                onBlur={() => setActiveField('')}
                underlineColor={activeField === 'make' ? '#8f0b0b' : '#d0d0d0'}
                activeUnderlineColor="#8f0b0b"
                mode="flat"
                theme={{ colors: { primary: '#8f0b0b' } }}
              />
            </View>
          </View>

          {/* Car Model */}
          <View style={styles.inputGroup}>
            <View style={styles.iconContainer}>
              <MaterialIcons name="label" size={24} color="#8f0b0b" />
            </View>
            <View style={styles.fieldContainer}>
              <Text style={[
                styles.fieldLabel, 
                activeField === 'model' && styles.activeFieldLabel
              ]}>
                Model
              </Text>
              <TextInput
                value={formData.model}
                onChangeText={(text) => setFormData({ ...formData, model: text })}
                style={styles.input}
                onFocus={() => setActiveField('model')}
                onBlur={() => setActiveField('')}
                underlineColor={activeField === 'model' ? '#8f0b0b' : '#d0d0d0'}
                activeUnderlineColor="#8f0b0b"
                mode="flat"
                theme={{ colors: { primary: '#8f0b0b' } }}
              />
            </View>
          </View>

          {/* Car Color */}
          <View style={styles.inputGroup}>
            <View style={styles.iconContainer}>
              <MaterialIcons name="palette" size={24} color="#8f0b0b" />
            </View>
            <View style={styles.fieldContainer}>
              <Text style={[
                styles.fieldLabel, 
                activeField === 'color' && styles.activeFieldLabel
              ]}>
                Color
              </Text>
              <TextInput
                value={formData.color}
                onChangeText={(text) => setFormData({ ...formData, color: text })}
                style={styles.input}
                onFocus={() => setActiveField('color')}
                onBlur={() => setActiveField('')}
                underlineColor={activeField === 'color' ? '#8f0b0b' : '#d0d0d0'}
                activeUnderlineColor="#8f0b0b"
                mode="flat"
                theme={{ colors: { primary: '#8f0b0b' } }}
              />
            </View>
          </View>

          {(error || contextError) && (
            <Text style={styles.errorText}>
              {error || contextError}
            </Text>
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.saveButton}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.saveButtonText}>
            {loading ? 'Saving...' : 'Save Changes'}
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
  tagsInputContainer: {
    marginBottom: 8,
  },
  tagInput: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
  },
  tagsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginBottom: 8,
  },
  tagText: {
    marginRight: 4,
  },
  addInfoSection: {
    padding: 16,
    marginTop: 8,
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
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
});
