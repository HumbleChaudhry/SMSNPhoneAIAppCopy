import React from 'react';
import { View, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { Text, Button, Card, Surface, useTheme, ActivityIndicator, TextInput } from 'react-native-paper';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../contexts/AuthContext';
import { useState, useEffect } from 'react';
import { appColors } from '../../../../src/theme';

interface InvitationDetails {
  id: string;
  token: string;
  company_id: string;
  company_name: string;
  email: string;
  role: string;
  inviter_email: string | null;
  status: string;
  message: string | null;
  created_at: string;
  expires_at: string;
}

export default function InvitationPage() {
  const { id, token } = useLocalSearchParams();
  const router = useRouter();
  const theme = useTheme();
  const { user, signIn, signUp } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignUp, setShowSignUp] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<'none' | 'accepting' | 'rejected' | 'complete'>('none');
  
  useEffect(() => {
    // Check if we have a user session
    const checkSession = async () => {
      try {
        // If user is already logged in, we can proceed directly
        if (user) {
          setEmail(user.email || '');
          await fetchInvitationDetails();
        } else {
          // No user, we'll need auth
          setShowSignUp(true);
          await fetchInvitationDetails();
        }
      } catch (error) {
        console.error('Error checking session:', error);
        setErrorMessage('Unable to verify your session. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    
    checkSession();
  }, [user, id, token]);
  
  const fetchInvitationDetails = async () => {
    if (!id || !token) {
      setErrorMessage('Invalid invitation link. Missing ID or token.');
      setLoading(false);
      return;
    }
    
    try {
      // Use the RPC function to verify the invitation
      const { data, error } = await supabase.rpc('get_invitation_by_token', {
        p_invitation_id: id as string,
        p_token: token as string
      });
      
      if (error) throw error;
      
      if (!data) {
        setErrorMessage('Invalid or expired invitation link.');
        setLoading(false);
        return;
      }
      
      // Store invitation details
      setInvitation(data);
      
      // Pre-fill email if available
      if (data.email && !email) {
        setEmail(data.email);
      }
      
      // If the invitation is already accepted, show appropriate message
      if (data.status === 'accepted') {
        setProcessingStatus('complete');
      } else if (data.status === 'rejected') {
        setProcessingStatus('rejected');
      }
    } catch (error: any) {
      console.error('Error loading invitation:', error);
      setErrorMessage('Failed to load invitation details: ' + error.message);
    } finally {
      setLoading(false);
    }
  };
  
  const handleLogin = async () => {
    if (!email || !password) {
      setErrorMessage('Please enter your email and password');
      return;
    }
    
    try {
      setLoading(true);
      const { error } = await signIn(email, password);
      
      if (error) throw error;
      
      // Will load invitation after login via useEffect
    } catch (error: any) {
      console.error('Error signing in:', error);
      setErrorMessage('Login failed: ' + error.message);
      setLoading(false);
    }
  };
  
  const handleSignUp = async () => {
    if (!email || !password) {
      setErrorMessage('Please enter your email and password');
      return;
    }
    
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match');
      return;
    }
    
    try {
      setLoading(true);
      const { error } = await signUp(email, password);
      
      if (error) throw error;
      
      // Will proceed to handle invitation after signup via useEffect
    } catch (error: any) {
      console.error('Error signing up:', error);
      setErrorMessage('Sign up failed: ' + error.message);
      setLoading(false);
    }
  };
  
  const handleAcceptInvitation = async () => {
    if (!invitation || !user) {
      setErrorMessage('Unable to accept invitation. Please make sure you are logged in.');
      return;
    }
    
    try {
      setProcessingStatus('accepting');
      
      // Call the function to accept the invitation
      const { data, error } = await supabase.rpc('accept_company_invitation', {
        p_invitation_id: invitation.id,
        p_token: invitation.token
      });
      
      if (error) throw error;
      
      // Mark as complete
      setProcessingStatus('complete');
      
      // Wait a moment and then navigate to the dashboard
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
    } catch (error: any) {
      console.error('Error accepting invitation:', error);
      setErrorMessage('Failed to accept invitation: ' + error.message);
      setProcessingStatus('none');
    }
  };
  
  const handleRejectInvitation = async () => {
    if (!invitation) {
      setErrorMessage('Unable to reject invitation. Invalid invitation details.');
      return;
    }
    
    try {
      // Call the function to reject the invitation
      const { error } = await supabase.rpc('reject_company_invitation', {
        p_invitation_id: invitation.id,
        p_token: invitation.token
      });
      
      if (error) throw error;
      
      // Mark as rejected
      setProcessingStatus('rejected');
    } catch (error: any) {
      console.error('Error rejecting invitation:', error);
      setErrorMessage('Failed to reject invitation: ' + error.message);
    }
  };
  
  const renderAuthForm = () => (
    <Surface style={styles.formContainer} elevation={2}>
      <Text variant="titleLarge" style={styles.formTitle}>
        {user ? 'Complete Your Invitation' : 'Sign In or Create Account'}
      </Text>
      
      {!user && (
        <>
          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            disabled={!!invitation?.email}
            style={styles.input}
            mode="outlined"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          
          <TextInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={styles.input}
            mode="outlined"
          />
          
          {showSignUp && (
            <TextInput
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              style={styles.input}
              mode="outlined"
            />
          )}
          
          <View style={styles.authActions}>
            {showSignUp ? (
              <>
                <Button 
                  mode="outlined" 
                  onPress={() => setShowSignUp(false)}
                  style={styles.authButton}
                >
                  Back to Login
                </Button>
                <Button 
                  mode="contained" 
                  onPress={handleSignUp}
                  loading={loading}
                  style={[styles.authButton, { backgroundColor: appColors.primary }]}
                >
                  Sign Up
                </Button>
              </>
            ) : (
              <>
                <Button 
                  mode="outlined" 
                  onPress={() => setShowSignUp(true)}
                  style={styles.authButton}
                >
                  Create Account
                </Button>
                <Button 
                  mode="contained" 
                  onPress={handleLogin}
                  loading={loading}
                  style={[styles.authButton, { backgroundColor: appColors.primary }]}
                >
                  Sign In
                </Button>
              </>
            )}
          </View>
        </>
      )}
    </Surface>
  );
  
  const renderInvitationDetails = () => {
    if (!invitation) return null;
    
    return (
      <Card style={styles.invitationCard}>
        <Card.Content>
          <Text variant="titleLarge">Company Invitation</Text>
          <Text variant="bodyLarge" style={{marginTop: 8}}>
            You've been invited to join <Text style={{fontWeight: 'bold'}}>{invitation.company_name}</Text>
          </Text>
          
          <Text variant="bodyMedium" style={{marginTop: 16}}>
            Role: <Text style={{fontWeight: 'bold'}}>{invitation.role}</Text>
          </Text>
          
          {invitation.inviter_email && (
            <Text variant="bodyMedium" style={{marginTop: 8}}>
              Invited by: {invitation.inviter_email}
            </Text>
          )}
          
          {invitation.message && (
            <Text variant="bodyMedium" style={{marginTop: 16}}>
              Message: {invitation.message}
            </Text>
          )}
          
          <Text variant="bodySmall" style={{marginTop: 16, color: theme.colors.outline}}>
            This invitation will expire on {new Date(invitation.expires_at).toLocaleDateString()}
          </Text>
        </Card.Content>
        
        {processingStatus === 'none' && user && (
          <Card.Actions style={styles.cardActions}>
            <Button 
              mode="outlined" 
              onPress={handleRejectInvitation}
              style={styles.actionButton}
            >
              Decline
            </Button>
            <Button 
              mode="contained" 
              onPress={handleAcceptInvitation}
              style={[styles.actionButton, { backgroundColor: appColors.primary }]}
            >
              Accept Invitation
            </Button>
          </Card.Actions>
        )}
        
        {processingStatus === 'accepting' && (
          <Card.Actions style={styles.cardActions}>
            <ActivityIndicator size="small" />
            <Text style={{marginLeft: 8}}>Processing your invitation...</Text>
          </Card.Actions>
        )}
        
        {processingStatus === 'complete' && (
          <Card.Actions style={styles.cardActions}>
            <Text style={{color: 'green'}}>
              Invitation accepted! Redirecting to dashboard...
            </Text>
          </Card.Actions>
        )}
        
        {processingStatus === 'rejected' && (
          <Card.Actions style={styles.cardActions}>
            <Text style={{color: theme.colors.error}}>
              Invitation declined.
            </Text>
          </Card.Actions>
        )}
      </Card>
    );
  };
  
  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <Stack.Screen options={{ title: "Company Invitation" }} />
        <ActivityIndicator size="large" />
        <Text style={{marginTop: 16}}>Loading invitation...</Text>
      </SafeAreaView>
    );
  }
  
  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ title: "Company Invitation" }} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          {errorMessage && (
            <Surface style={styles.errorContainer} elevation={2}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </Surface>
          )}
          
          {renderInvitationDetails()}
          
          {(!user || processingStatus === 'none') && renderAuthForm()}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    padding: 16,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  invitationCard: {
    marginBottom: 24,
  },
  formContainer: {
    padding: 16,
    borderRadius: 8,
  },
  formTitle: {
    marginBottom: 16,
    textAlign: 'center',
  },
  input: {
    marginBottom: 16,
  },
  cardActions: {
    justifyContent: 'flex-end',
    padding: 16,
  },
  authActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  authButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  actionButton: {
    marginLeft: 8,
  },
  errorContainer: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 8,
    backgroundColor: '#FFEBEE',
  },
  errorText: {
    color: '#B71C1C',
  },
}); 