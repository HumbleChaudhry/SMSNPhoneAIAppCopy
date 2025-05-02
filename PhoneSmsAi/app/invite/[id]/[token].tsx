import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Image, ScrollView, Alert } from 'react-native';
import { Text, Button, Surface, Card, Chip, TextInput } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../contexts/AuthContext';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { appColors } from '../../../src/theme';

interface InvitationDetails {
  isValid: boolean;
  companyName: string | null;
  inviterEmail: string | null;
  role: string | null;
  email: string | null;
}

export default function InvitationPage() {
  const { id, token } = useLocalSearchParams();
  const router = useRouter();
  const { user, signIn, signUp } = useAuth();
  const { fetchCompanies } = useCompanyStore();
  
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Authentication form states
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  useEffect(() => {
    if (!id || !token) {
      setError('Invalid invitation link');
      setLoading(false);
      return;
    }
    
    checkInvitation();
  }, [id, token]);
  
  useEffect(() => {
    // If we have a valid invitation and user, allow acceptance
    if (invitation?.isValid && user) {
      // Auto-check if emails match
      if (invitation.email && user.email !== invitation.email) {
        setError(`This invitation was sent to ${invitation.email} but you're logged in as ${user.email}`);
      } else {
        // Clear any previous errors when user logs in with the correct email
        setError(null);
      }
    }
  }, [user, invitation]);
  
  const checkInvitation = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check if the invitation is valid using the RPC function
      const { data, error } = await supabase
        .rpc('check_invitation_valid', { 
          invitation_id: id as string, 
          token: token as string 
        });
      
      if (error) {
        console.error('Error checking invitation:', error);
        setError('Failed to validate invitation');
        return;
      }
      
      if (!data || !data.is_valid) {
        setError('This invitation is invalid or has expired');
        return;
      }
      
      setInvitation({
        isValid: true,
        companyName: data.company_name,
        inviterEmail: data.inviter_email,
        role: data.role,
        email: data.email
      });
      
      // Pre-fill email form if invitation includes an email
      if (data.email) {
        setEmail(data.email);
      }
    } catch (err) {
      console.error('Unexpected error:', err);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };
  
  const handleAuth = async () => {
    if (!email) {
      setError('Please enter your email address');
      return;
    }
    
    if (!password) {
      setError('Please enter your password');
      return;
    }
    
    if (authMode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    // Check if the email matches the invitation
    if (invitation?.email && email !== invitation.email) {
      setError(`This invitation was sent to ${invitation.email}. Please use that email address.`);
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      
      let result;
      if (authMode === 'signin') {
        result = await signIn(email, password);
      } else {
        result = await signUp(email, password);
      }
      
      if (result.error) {
        setError(result.error.message);
        setLoading(false);
        return;
      }
      
      // Authentication successful - the protected route system will keep us on this page
      // and we can now accept the invitation
      setShowAuthForm(false);
      
      // After successful login, check if we can auto-accept the invitation
      if (result.user && invitation?.isValid) {
        // Slight delay to ensure auth is fully processed
        setTimeout(() => {
          acceptInvitation();
        }, 500);
      }
    } catch (err: any) {
      console.error('Authentication error:', err);
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };
  
  const acceptInvitation = async () => {
    if (!user) {
      // Show the auth form if user isn't logged in
      setShowAuthForm(true);
      return;
    }
    
    try {
      setAccepting(true);
      setError(null);
      
      // Check if the invitation is for a different email than the user's
      if (invitation?.email && user.email !== invitation.email) {
        setError(`This invitation was sent to ${invitation.email} but you're logged in as ${user.email}`);
        setAccepting(false);
        return;
      }
      
      // Accept the invitation using the RPC function
      const { data, error } = await supabase
        .rpc('accept_company_invitation', {
          p_invitation_id: id as string,
          p_token: token as string
        });
      
      if (error) {
        console.error('Error accepting invitation:', error);
        setError('Failed to join the company');
        return;
      }
      
      if (!data) {
        setError('Failed to join the company');
        return;
      }
      
      // Refresh companies list
      await fetchCompanies();
      
      // Show success alert
      Alert.alert(
        "Success!",
        `You've successfully joined ${invitation?.companyName || 'the company'}.`,
        [
          { text: "OK", onPress: () => router.replace('/') }
        ]
      );
    } catch (err) {
      console.error('Unexpected error:', err);
      setError('An unexpected error occurred');
    } finally {
      setAccepting(false);
    }
  };
  
  const handleRedirectToHome = () => {
    router.replace('/');
  };
  
  const renderAuthForm = () => {
    return (
      <Card style={styles.authCard}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.authTitle}>
            {authMode === 'signin' ? 'Sign In' : 'Create Account'}
          </Text>
          
          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            disabled={!!invitation?.email}
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
          />
          
          <TextInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={styles.input}
          />
          
          {authMode === 'signup' && (
            <TextInput
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              style={styles.input}
            />
          )}
          
          <Button
            mode="contained"
            onPress={handleAuth}
            loading={loading}
            style={[styles.authButton, { backgroundColor: appColors.primary }]}
          >
            {authMode === 'signin' ? 'Sign In' : 'Sign Up'}
          </Button>
          
          <Button
            mode="text"
            onPress={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
            style={styles.switchButton}
          >
            {authMode === 'signin' ? 'Need an account? Sign Up' : 'Already have an account? Sign In'}
          </Button>
        </Card.Content>
      </Card>
    );
  };
  
  if (loading && !invitation) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={appColors.primary} />
        <Text style={styles.loadingText}>Checking invitation...</Text>
      </View>
    );
  }
  
  if (error && !showAuthForm) {
    return (
      <View style={styles.container}>
        <Surface style={styles.errorCard}>
          <Text variant="headlineSmall" style={styles.errorTitle}>
            Invalid Invitation
          </Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <Button 
            mode="contained" 
            onPress={handleRedirectToHome}
            style={{ backgroundColor: appColors.primary, marginTop: 20 }}
          >
            Go Home
          </Button>
        </Surface>
      </View>
    );
  }
  
  if (!invitation?.isValid && !showAuthForm) {
    return (
      <View style={styles.container}>
        <Surface style={styles.errorCard}>
          <Text variant="headlineSmall" style={styles.errorTitle}>
            Invitation Not Found
          </Text>
          <Text style={styles.errorMessage}>
            This invitation may have expired or been cancelled.
          </Text>
          <Button 
            mode="contained" 
            onPress={handleRedirectToHome}
            style={{ backgroundColor: appColors.primary, marginTop: 20 }}
          >
            Go Home
          </Button>
        </Surface>
      </View>
    );
  }
  
  return (
    <ScrollView style={styles.scrollView}>
      <View style={styles.container}>
        {error && (
          <Surface style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </Surface>
        )}
        
        <Card style={styles.invitationCard}>
          <Card.Content>
            <View style={styles.logoContainer}>
              {/* Placeholder for company logo */}
              <View style={styles.logoPlaceholder}>
                <Text variant="displayMedium" style={styles.logoText}>
                  {invitation?.companyName?.substring(0, 1) || '?'}
                </Text>
              </View>
            </View>
            
            <Text variant="headlineMedium" style={styles.companyName}>
              {invitation?.companyName}
            </Text>
            
            <Text variant="titleMedium" style={styles.inviteText}>
              You've been invited to join as a
            </Text>
            
            <Chip
              style={styles.roleChip}
              textStyle={{ color: '#333', fontWeight: 'bold' }}
            >
              {invitation?.role?.toUpperCase() || 'MEMBER'}
            </Chip>
            
            {invitation?.inviterEmail && (
              <Text style={styles.inviterText}>
                Invited by: {invitation.inviterEmail}
              </Text>
            )}
            
            {invitation?.email && (
              <Text style={styles.emailText}>
                This invitation was sent to: {invitation.email}
              </Text>
            )}
            
            {!showAuthForm && (
              <View style={styles.actionButtons}>
                <Button 
                  mode="outlined" 
                  onPress={handleRedirectToHome}
                  style={styles.cancelButton}
                >
                  Cancel
                </Button>
                <Button 
                  mode="contained" 
                  onPress={acceptInvitation}
                  loading={accepting}
                  disabled={accepting}
                  style={styles.acceptButton}
                >
                  {user ? 'Join Company' : 'Sign In & Join'}
                </Button>
              </View>
            )}
          </Card.Content>
        </Card>
        
        {showAuthForm && renderAuthForm()}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  invitationCard: {
    width: '100%',
    maxWidth: 500,
    marginVertical: 16,
  },
  authCard: {
    width: '100%',
    maxWidth: 500,
    marginBottom: 16,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  logoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: appColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: 'white',
  },
  companyName: {
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: 16,
  },
  inviteText: {
    textAlign: 'center',
    marginBottom: 8,
  },
  roleChip: {
    alignSelf: 'center',
    marginBottom: 16,
    backgroundColor: '#E1BEE7',
  },
  inviterText: {
    textAlign: 'center',
    marginBottom: 8,
    color: '#757575',
  },
  emailText: {
    textAlign: 'center',
    marginBottom: 16,
    fontStyle: 'italic',
    color: '#757575',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  cancelButton: {
    flex: 1,
    marginRight: 8,
    borderColor: appColors.primary,
  },
  acceptButton: {
    flex: 1,
    marginLeft: 8,
    backgroundColor: appColors.primary,
  },
  errorCard: {
    padding: 16,
    width: '100%',
    maxWidth: 500,
  },
  errorTitle: {
    textAlign: 'center',
    marginBottom: 16,
    color: '#D32F2F',
  },
  errorMessage: {
    textAlign: 'center',
    marginBottom: 16,
  },
  loadingText: {
    marginTop: 16,
    textAlign: 'center',
  },
  errorBanner: {
    backgroundColor: '#FFCDD2',
    padding: 12,
    width: '100%',
    maxWidth: 500,
    marginBottom: 16,
    borderRadius: 4,
  },
  errorBannerText: {
    color: '#B71C1C',
    textAlign: 'center',
  },
  authTitle: {
    textAlign: 'center',
    marginBottom: 16,
  },
  input: {
    marginBottom: 16,
  },
  authButton: {
    marginTop: 8,
  },
  switchButton: {
    marginTop: 16,
  },
}); 