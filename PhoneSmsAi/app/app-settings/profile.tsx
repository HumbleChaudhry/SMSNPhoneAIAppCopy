import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, TextInput, Button, IconButton, Portal, Dialog, Avatar, HelperText, Surface } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, session } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [passwordDialogVisible, setPasswordDialogVisible] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: user?.user_metadata?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const userInitials = formData.name 
    ? formData.name.split(' ').map((n: string) => n[0]).join('').toUpperCase()
    : user?.email?.substring(0, 2).toUpperCase() || '??';

  const updateProfile = async () => {
    if (!user) return;
    
    setLoading(true);
    setError('');
    
    try {
      // Update user metadata
      const { data, error: updateError } = await supabase.auth.updateUser({
        email: formData.email !== user.email ? formData.email : undefined,
        phone: formData.phone !== user.phone ? formData.phone : undefined,
        data: {
          name: formData.name
        }
      });

      if (updateError) throw updateError;
      
      setShowSuccess(true);
    } catch (error: any) {
      setError(error.message || 'Failed to update profile');
      console.error('Error updating profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const updatePassword = async () => {
    if (!user) return;
    
    // Validate passwords
    if (passwordData.newPassword.length < 8) {
      setError('New password must be at least 8 characters');
      return;
    }
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const { error: passwordError } = await supabase.auth.updateUser({
        password: passwordData.newPassword
      });

      if (passwordError) throw passwordError;
      
      // Clear password fields and close dialog
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setPasswordDialogVisible(false);
      setShowSuccess(true);
    } catch (error: any) {
      setError(error.message || 'Failed to update password');
      console.error('Error updating password:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Surface style={styles.container}>
      <View style={styles.header}>
        <Button 
          icon="arrow-left" 
          mode="text" 
          onPress={() => router.back()}
          style={styles.backButton}
          textColor="#8F0B0B"
        >
          Back
        </Button>
        <Text variant="headlineMedium" style={styles.title}>Profile Settings</Text>
        <View style={{width: 50}} />
      </View>

      <ScrollView style={styles.scrollContainer}>
        <View style={styles.content}>
          <View style={styles.avatarContainer}>
            <Avatar.Text 
              size={100} 
              label={userInitials}
              style={styles.avatar}
              color="#FFFFFF"
            />
          </View>

          <TextInput
            label="Full Name"
            value={formData.name}
            onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
            style={styles.input}
            mode="outlined"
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
            label="Phone Number"
            value={formData.phone || ''}
            onChangeText={(text) => setFormData(prev => ({ ...prev, phone: text }))}
            style={styles.input}
            mode="outlined"
            keyboardType="phone-pad"
          />

          {error ? (
            <HelperText type="error" visible={!!error}>
              {error}
            </HelperText>
          ) : null}

          <Button
            mode="contained"
            onPress={updateProfile}
            style={styles.saveButton}
            loading={loading}
            disabled={loading}
          >
            Save Changes
          </Button>

          <Button
            mode="outlined"
            onPress={() => setPasswordDialogVisible(true)}
            style={styles.passwordButton}
            icon="lock"
          >
            Change Password
          </Button>
        </View>

        <Portal>
          <Dialog visible={passwordDialogVisible} onDismiss={() => setPasswordDialogVisible(false)}>
            <Dialog.Title>Change Password</Dialog.Title>
            <Dialog.Content>
              <TextInput
                label="Current Password"
                value={passwordData.currentPassword}
                onChangeText={(text) => setPasswordData(prev => ({ ...prev, currentPassword: text }))}
                style={styles.dialogInput}
                mode="outlined"
                secureTextEntry
              />
              
              <TextInput
                label="New Password"
                value={passwordData.newPassword}
                onChangeText={(text) => setPasswordData(prev => ({ ...prev, newPassword: text }))}
                style={styles.dialogInput}
                mode="outlined"
                secureTextEntry
              />
              
              <TextInput
                label="Confirm New Password"
                value={passwordData.confirmPassword}
                onChangeText={(text) => setPasswordData(prev => ({ ...prev, confirmPassword: text }))}
                style={styles.dialogInput}
                mode="outlined"
                secureTextEntry
              />
              
              {error ? (
                <HelperText type="error" visible={!!error}>
                  {error}
                </HelperText>
              ) : null}
            </Dialog.Content>
            <Dialog.Actions>
              <Button onPress={() => setPasswordDialogVisible(false)}>Cancel</Button>
              <Button onPress={updatePassword} loading={loading}>Update</Button>
            </Dialog.Actions>
          </Dialog>

          <Dialog visible={showSuccess} onDismiss={() => setShowSuccess(false)}>
            <Dialog.Title>Success</Dialog.Title>
            <Dialog.Content>
              <Text>Your profile has been updated successfully!</Text>
            </Dialog.Content>
            <Dialog.Actions>
              <Button onPress={() => setShowSuccess(false)}>OK</Button>
            </Dialog.Actions>
          </Dialog>
        </Portal>
      </ScrollView>
    </Surface>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  title: {
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  backButton: {
    marginLeft: -8,
  },
  scrollContainer: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    backgroundColor: '#8F0B0B',
  },
  input: {
    marginBottom: 16,
  },
  saveButton: {
    marginTop: 24,
    backgroundColor: '#8F0B0B',
  },
  passwordButton: {
    marginTop: 16,
    borderColor: '#8F0B0B',
  },
  dialogInput: {
    marginBottom: 12,
  },
}); 