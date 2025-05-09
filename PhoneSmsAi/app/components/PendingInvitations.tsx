import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Card, Text, Button, Modal, Portal, ActivityIndicator, Surface } from 'react-native-paper';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'expo-router';
import { appColors } from '../../src/theme';
import { useAuth } from '../../contexts/AuthContext';

interface Invitation {
  id: string;
  token: string;
  company_id: string;
  company_name: string;
  role: string;
  inviter_email?: string;
  created_at: string;
  expires_at: string;
  message?: string;
}

export default function PendingInvitations() {
  const router = useRouter();
  const { user } = useAuth();
  const [pendingInvitations, setPendingInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [processingInvitation, setProcessingInvitation] = useState<string | null>(null);
  
  useEffect(() => {
    // Only check for invitations when user is authenticated
    if (user) {
      checkForInvitations();
    }
  }, [user]);
  
  const checkForInvitations = async () => {
    try {
      setLoading(true);
      
      // Add safeguard - check if we're authenticated before proceeding
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session) {
        // Not authenticated, silently exit
        console.log('Skipping invitation check - user not authenticated');
        setPendingInvitations([]);
        setVisible(false);
        return;
      }
      
      const { data, error } = await supabase.rpc('get_my_invitations');
      
      if (error) throw error;
      
      if (data && data.length > 0) {
        setPendingInvitations(data);
        setVisible(true);
      } else {
        setPendingInvitations([]);
      }
    } catch (err: any) {
      console.error('Error checking for invitations:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  const handleAcceptInvitation = async (invitation: Invitation) => {
    try {
      setProcessingInvitation(invitation.id);
      
      const { data, error } = await supabase.rpc('accept_company_invitation', {
        p_invitation_id: invitation.id,
        p_token: invitation.token
      });
      
      if (error) throw error;
      
      // Remove this invitation from the list
      setPendingInvitations(prev => 
        prev.filter(inv => inv.id !== invitation.id)
      );
      
      // If no more invitations, close the modal
      if (pendingInvitations.length <= 1) {
        setVisible(false);
      }
      
      // Optional: refresh the company list or current view
      // You might want to trigger a refresh in your company store here
    } catch (err: any) {
      console.error('Error accepting invitation:', err);
      setError(err.message);
    } finally {
      setProcessingInvitation(null);
    }
  };
  
  const handleRejectInvitation = async (invitation: Invitation) => {
    try {
      setProcessingInvitation(invitation.id);
      
      const { error } = await supabase.rpc('reject_company_invitation', {
        p_invitation_id: invitation.id,
        p_token: invitation.token
      });
      
      if (error) throw error;
      
      // Remove this invitation from the list
      setPendingInvitations(prev => 
        prev.filter(inv => inv.id !== invitation.id)
      );
      
      // If no more invitations, close the modal
      if (pendingInvitations.length <= 1) {
        setVisible(false);
      }
    } catch (err: any) {
      console.error('Error rejecting invitation:', err);
      setError(err.message);
    } finally {
      setProcessingInvitation(null);
    }
  };
  
  const renderInvitationItem = ({ item }: { item: Invitation }) => (
    <Card style={styles.invitationCard}>
      <Card.Content>
        <Text variant="titleMedium">{item.company_name}</Text>
        
        <View style={styles.invitationDetail}>
          <Text variant="bodyMedium">Role: </Text>
          <Text variant="bodyMedium" style={styles.boldText}>{item.role}</Text>
        </View>
        
        {item.inviter_email && (
          <View style={styles.invitationDetail}>
            <Text variant="bodyMedium">Invited by: </Text>
            <Text variant="bodyMedium" style={styles.boldText}>{item.inviter_email}</Text>
          </View>
        )}
        
        {item.message && (
          <View style={styles.messageContainer}>
            <Text variant="bodyMedium">Message: </Text>
            <Text variant="bodyMedium">{item.message}</Text>
          </View>
        )}
      </Card.Content>
      
      <Card.Actions style={styles.cardActions}>
        <Button 
          mode="outlined" 
          onPress={() => handleRejectInvitation(item)}
          disabled={!!processingInvitation}
          loading={processingInvitation === item.id}
        >
          Decline
        </Button>
        <Button 
          mode="contained" 
          onPress={() => handleAcceptInvitation(item)}
          disabled={!!processingInvitation}
          loading={processingInvitation === item.id}
          style={{ backgroundColor: appColors.primary }}
        >
          Accept
        </Button>
      </Card.Actions>
    </Card>
  );
  
  return (
    <Portal>
      <Modal 
        visible={visible} 
        onDismiss={() => setVisible(false)}
        contentContainerStyle={styles.modalContainer}
      >
        <Surface style={styles.modalContent} elevation={4}>
          <Text variant="headlineMedium" style={styles.title}>Pending Invitations</Text>
          
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" />
              <Text style={styles.loadingText}>Loading invitations...</Text>
            </View>
          ) : error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
              <Button onPress={checkForInvitations}>Retry</Button>
            </View>
          ) : (
            <>
              <Text variant="bodyMedium" style={styles.subtitle}>
                You have been invited to join the following companies:
              </Text>
              
              <FlatList
                data={pendingInvitations}
                renderItem={renderInvitationItem}
                keyExtractor={item => item.id}
                style={styles.list}
                contentContainerStyle={styles.listContent}
              />
              
              <Button 
                mode="text" 
                onPress={() => setVisible(false)}
                style={styles.closeButton}
              >
                Dismiss
              </Button>
            </>
          )}
        </Surface>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    padding: 20,
    marginHorizontal: 20,
  },
  modalContent: {
    padding: 20,
    borderRadius: 8,
  },
  title: {
    textAlign: 'center',
    marginBottom: 16,
    color: appColors.primary,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 16,
  },
  list: {
    width: '100%',
    maxHeight: 400,
  },
  listContent: {
    paddingBottom: 8,
  },
  invitationCard: {
    marginBottom: 16,
  },
  invitationDetail: {
    flexDirection: 'row',
    marginTop: 8,
  },
  boldText: {
    fontWeight: 'bold',
  },
  messageContainer: {
    marginTop: 8,
  },
  cardActions: {
    justifyContent: 'space-between',
    marginTop: 8,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
  },
  errorContainer: {
    padding: 20,
    alignItems: 'center',
  },
  errorText: {
    color: 'red',
    marginBottom: 8,
  },
  closeButton: {
    marginTop: 16,
  },
}); 