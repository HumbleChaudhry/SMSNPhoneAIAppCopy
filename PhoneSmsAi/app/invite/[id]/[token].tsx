import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Image } from 'react-native';
import { Text, Button, Surface, Card, Chip } from 'react-native-paper';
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
  const { user } = useAuth();
  const { fetchCompanies } = useCompanyStore();
  
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    if (!id || !token) {
      setError('Invalid invitation link');
      setLoading(false);
      return;
    }
    
    checkInvitation();
  }, [id, token]);
  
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
    } catch (err) {
      console.error('Unexpected error:', err);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };
  
  const acceptInvitation = async () => {
    if (!user) {
      // If user is not logged in, redirect to sign in
      if (invitation?.email) {
        router.push({
          pathname: '/auth/sign-in',
          params: { 
            redirectTo: `/invite/${id}/${token}`,
            email: invitation.email
          }
        });
      } else {
        router.push({
          pathname: '/auth/sign-in',
          params: { redirectTo: `/invite/${id}/${token}` }
        });
      }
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
          invitation_id: id as string,
          token: token as string,
          accepting_user_id: user.id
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
      
      // Show success message and redirect
      router.replace('/');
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
  
  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={appColors.primary} />
        <Text style={styles.loadingText}>Checking invitation...</Text>
      </View>
    );
  }
  
  if (error) {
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
  
  if (!invitation?.isValid) {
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
    <View style={styles.container}>
      <Card style={styles.invitationCard}>
        <Card.Content>
          <View style={styles.logoContainer}>
            {/* Placeholder for company logo */}
            <View style={styles.logoPlaceholder}>
              <Text variant="displayMedium" style={styles.logoText}>
                {invitation.companyName?.substring(0, 1) || '?'}
              </Text>
            </View>
          </View>
          
          <Text variant="headlineMedium" style={styles.companyName}>
            {invitation.companyName}
          </Text>
          
          <Text variant="titleMedium" style={styles.inviteText}>
            You've been invited to join as a
          </Text>
          
          <Chip
            style={styles.roleChip}
            textStyle={{ color: '#333', fontWeight: 'bold' }}
          >
            {invitation.role?.toUpperCase() || 'MEMBER'}
          </Chip>
          
          {invitation.inviterEmail && (
            <Text style={styles.inviterText}>
              Invited by: {invitation.inviterEmail}
            </Text>
          )}
          
          {invitation.email && (
            <Text style={styles.emailText}>
              This invitation was sent to: {invitation.email}
            </Text>
          )}
          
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
        </Card.Content>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 16,
    color: '#555',
  },
  errorCard: {
    padding: 20,
    borderRadius: 8,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  errorTitle: {
    color: '#D32F2F',
    marginBottom: 16,
    textAlign: 'center',
  },
  errorMessage: {
    color: '#666',
    textAlign: 'center',
    marginBottom: 10,
  },
  invitationCard: {
    width: '100%',
    maxWidth: 500,
    borderRadius: 12,
    overflow: 'hidden',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: appColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    color: 'white',
  },
  companyName: {
    textAlign: 'center',
    marginBottom: 24,
    fontWeight: 'bold',
  },
  inviteText: {
    textAlign: 'center',
    marginBottom: 12,
  },
  roleChip: {
    alignSelf: 'center',
    marginBottom: 24,
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
  },
  inviterText: {
    textAlign: 'center',
    marginBottom: 8,
    color: '#666',
  },
  emailText: {
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
    marginBottom: 24,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  cancelButton: {
    flex: 1,
    marginRight: 8,
    borderColor: '#9E9E9E',
  },
  acceptButton: {
    flex: 2,
    marginLeft: 8,
    backgroundColor: appColors.primary,
  },
}); 