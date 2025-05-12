import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, Alert, Platform, Linking, ActivityIndicator } from 'react-native';
import { Text, Button, Surface, IconButton, Portal, Modal, Menu, Divider, Avatar, Chip, useTheme } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useCompanyStore } from '../../src/stores/CompanyStore';
import { useAuth } from '../../contexts/AuthContext';
import { appColors } from '../../src/theme';
import InviteForm, { ROLES, RoleType } from '../components/InviteForm';

interface TeamMember {
  id: string;
  user_id: string;
  company_id: string;
  role: string;
  user_email?: string;
  user_name?: string;
  created_at: string;
  auth_users?: {
    email: string;
  } | null;
}

interface Invitation {
  id: string;
  email: string;
  company_id: string;
  status: string;
  role: string;
  created_at: string;
  expires_at: string;
  invitation_link?: string;
}

export default function TeamMembersScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { company } = useCompanyStore();
  const { user } = useAuth();
  
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<RoleType>('member');
  const [loading, setLoading] = useState(false);
  const [inviteModalVisible, setInviteModalVisible] = useState(false);
  const [roleModalVisible, setRoleModalVisible] = useState(false);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [roleEditMenuVisible, setRoleEditMenuVisible] = useState(false);
  const [selectedNewRole, setSelectedNewRole] = useState<RoleType>('member');
  const [loadingMessage, setLoadingMessage] = useState<string | null>(null);
  const [resendCooldowns, setResendCooldowns] = useState<Record<string, number>>({});

  useEffect(() => {
    const interval = setInterval(() => {
      setResendCooldowns(prev => {
        const updated = {...prev};
        Object.keys(updated).forEach(key => {
          if (updated[key] > 0) {
            updated[key] -= 1;
          }
        });
        return updated;
      });
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);

  // Only fetch data when component mounts or company changes
  useEffect(() => {
    if (company) {
      fetchTeamMembers();
      fetchInvitations();
    }
  }, [company]);

  const fetchTeamMembers = async () => {
    if (!company) return;
    
    try {
      setLoading(true);
      
      // Fetch team members without the join first
      const { data, error } = await supabase
        .from('company_members')
        .select(`
          id,
          user_id,
          company_id,
          role,
          created_at
        `)
        .eq('company_id', company.id);
      
      if (error) throw error;
      
      // Get user emails in a separate query
      const userIds = data.map(member => member.user_id);
      
      // Only try to get auth users if we have members
      let userEmails: Record<string, string> = {};
      if (userIds.length > 0) {
        try {
          // First try to get the user's profile from the profiles table
          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('id, email')
            .in('id', userIds);
          
          if (!profileError && profileData && profileData.length > 0) {
            // Create a map of user_id to email from profiles
            profileData.forEach(profile => {
              if (profile.id && profile.email) {
                userEmails[profile.id] = profile.email;
              }
            });
          }
          
          // For any missing emails, use fallbacks
          for (const memberId of userIds) {
            if (!userEmails[memberId]) {
              // Set all remaining members to use placeholder emails
              userEmails[memberId] = memberId === user?.id ? 
                (user?.email || `owner@example.com`) : 
                `user_${memberId.substring(0, 4)}@example.com`;
            }
          }
        } catch (error) {
          console.error('Error handling user emails:', error);
          
          // Fallback to at least show the current user's email
          if (user?.id && user?.email) {
            userEmails[user.id] = user.email;
          }
        }
      }
      
      // Transform the data to include user information
      const transformedMembers = data.map(member => {
        return {
          ...member,
          user_email: userEmails[member.user_id] || undefined,
        };
      });
      
      setMembers(transformedMembers as TeamMember[]);
      
      // Set the current user's role
      const currentMember = transformedMembers.find(m => m.user_id === user?.id);
      if (currentMember) {
        setCurrentUserRole(currentMember.role as RoleType);
      }
    } catch (error) {
      console.error('Error fetching team members:', error);
      Alert.alert('Error', 'Failed to load team members');
    } finally {
      setLoading(false);
    }
  };

  const fetchInvitations = async () => {
    if (!company) return;
    
    try {
      // Use the new SECURITY DEFINER function to safely get invitations
      const { data, error } = await supabase
        .rpc('get_company_invitations', { p_company_id: company.id });
      
      if (error) throw error;
      
      // Data already includes invitation links and user info
      setInvitations(data || []);
    } catch (error: any) {
      console.error('Error fetching invitations:', error);
      // Don't display alert to the user as this isn't critical
    }
  };

  // Handle invite submission
  const handleInviteSubmit = useCallback(async (email: string, name: string, role: RoleType) => {
    if (!company || !user) return;
    
    if (!email.trim()) {
      Alert.alert('Error', 'Email is required');
      return;
    }
    
    // Check if email is already invited
    const emailToInvite = email.trim().toLowerCase();
    if (invitations.some(invite => invite.email.toLowerCase() === emailToInvite)) {
      Alert.alert(
        'Duplicate Invitation', 
        'This email has already been invited. Would you like to resend the invitation?',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Resend', 
            onPress: () => {
              // Find the invitation and resend it
              const existingInvite = invitations.find(
                invite => invite.email.toLowerCase() === emailToInvite
              );
              if (existingInvite) {
                resendInvitation(existingInvite.id);
              }
            } 
          }
        ]
      );
      return;
    }
    
    // Also check if email is already a member
    if (members.some(member => member.user_email?.toLowerCase() === emailToInvite)) {
      Alert.alert('Error', 'This email already belongs to a team member');
      return;
    }
    
    try {
      // Show loading overlay
      setLoadingMessage('Sending invitation...');
      setLoading(true);
      
      // Prepare invitation details
      const roleName = role;
      const message = name.trim() || null;
      
      // Generate the base URL
      const baseUrl = Platform.OS === 'web' 
        ? (typeof window !== 'undefined' && window.location ? window.location.origin : 'https://www.clientcomm.app')
        : 'https://www.clientcomm.app'; // Fallback for mobile
      
      // Create the invitation in the database directly
      const { data, error } = await supabase.rpc('send_company_invitation', {
        p_company_id: company.id,
        p_email: emailToInvite,
        p_role: roleName,
        p_message: message
      });
      
      if (error) {
        console.error('Error creating invitation:', error);
        
        if (error.message?.includes('permission')) {
          Alert.alert('Error', 'You do not have permission to invite users');
        } else {
          Alert.alert('Error', 'Failed to create invitation. Please try again.');
        }
        setLoadingMessage(null);
        return;
      }
      
      if (data) {
        // The function returns a JSON object with all invitation details
        const inviteData = data;
        const invitationId = inviteData.invitation_id;
        const token = inviteData.token;
        
        // Generate the real invitation link
        const realInviteLink = `${baseUrl}/invite/${invitationId}/${token}`;
        
        // Now send the email with the correct link
        try {
          await sendInvitationEmail({
            email: emailToInvite,
            inviteLink: realInviteLink,
            companyName: company.name,
            inviterEmail: user.email || 'noreply@clientcomm.app',
            role: roleName // Pass the role to the email function
          });
          
          // Close modal first
          setInviteModalVisible(false);
          setLoadingMessage(null);
          
          // Show success alert with the invitation link
          Alert.alert(
            'Invitation Sent',
            `An invitation has been sent to ${emailToInvite}.\n\nInvitation link:\n${realInviteLink}`,
            [
              { 
                text: 'Copy Link', 
                onPress: () => {
                  copyInviteLink(realInviteLink);
                } 
              },
              { text: 'OK' }
            ]
          );
        } catch (emailError) {
          console.error('Email sending error:', emailError);
          
          // Close modal first
          setInviteModalVisible(false);
          setLoadingMessage(null);
          
          // Invitation was created but email failed - still show success with manual link
          Alert.alert(
            'Invitation Created',
            `Invitation created but email couldn't be sent. Share this link manually:\n\n${realInviteLink}`,
            [
              { 
                text: 'Copy Link', 
                onPress: () => {
                  copyInviteLink(realInviteLink);
                } 
              },
              { text: 'OK' }
            ]
          );
      }
      
      // Refresh invitations list
      fetchInvitations();
      }
    } catch (error: any) {
      console.error('Error sending invitation:', error);
      Alert.alert('Error', 'Failed to send invitation. Please try again.');
    } finally {
      setLoading(false);
      setLoadingMessage(null);
    }
  }, [company, user, invitations, members]);

  // Function to send invitation email using the Edge Function
  const sendInvitationEmail = async ({ 
    email, 
    inviteLink, 
    companyName, 
    inviterEmail,
    role = 'member'
  }: { 
    email: string; 
    inviteLink: string; 
    companyName: string; 
    inviterEmail: string;
    role?: string;
  }) => {
    // Call the Supabase Edge Function directly
    try {
      console.log('Sending invitation email via Edge Function:', { email, inviteLink, role });
      
      const { data, error } = await supabase.functions.invoke('send-invite-email', {
        body: {
          email,
          invitation_link: inviteLink,
          company_name: companyName,
          inviter_email: inviterEmail,
          role
        }
      });
      
      if (error) {
        console.error('Edge function invocation error:', error);
        throw error;
      }
      
      // Check the response for success flag
      if (!data || data.success === false) {
        console.error('Edge function returned error:', data?.error || 'Unknown error');
        throw new Error(data?.error || 'Email sending failed');
      }
      
      console.log('Email sent successfully:', data);
      return data;
    } catch (error) {
      console.error('Edge function error:', error);
      
      // Return failure instead of showing alert (handled by calling function)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        method: 'failed' 
      };
    }
  };

  // Function to resend an invitation
  const resendInvitation = useCallback(async (invitationId: string) => {
    try {
      // Check cooldown first
      if (resendCooldowns[invitationId] && resendCooldowns[invitationId] > 0) {
        Alert.alert('Please wait', `You can resend this invitation in ${resendCooldowns[invitationId]} seconds.`);
        return;
      }
      
      setLoadingMessage('Resending invitation...');
      setLoading(true);
      
      // Get the invitation details first
      const invitation = invitations.find(inv => inv.id === invitationId);
      if (!invitation) {
        throw new Error('Invitation not found');
      }
      
      // Generate base URL
      const baseUrl = Platform.OS === 'web' 
        ? (typeof window !== 'undefined' && window.location ? window.location.origin : 'https://www.clientcomm.app')
        : 'https://www.clientcomm.app';
        
      // Always get the token from the database to ensure we have the latest
      const { data, error } = await supabase
        .from('company_invitations')
        .select('token')
        .eq('id', invitationId)
        .single();
        
      if (error || !data) throw new Error('Could not retrieve invitation token');
      const token = data.token;
      
      // Generate invitation link
      const inviteLink = `${baseUrl}/invite/${invitationId}/${token}`;
      
      // Resend the email
      await sendInvitationEmail({
        email: invitation.email,
        inviteLink,
        companyName: company?.name || 'ClientComm',
        inviterEmail: user?.email || 'noreply@clientcomm.app',
        role: invitation.role
      });
      
      // Set cooldown
      setResendCooldowns(prev => ({
        ...prev,
        [invitationId]: 60 // 60 second cooldown
      }));
      
      Alert.alert('Success', 'Invitation email resent successfully');
    } catch (error) {
      console.error('Error resending invitation:', error);
      Alert.alert('Error', 'Failed to resend invitation. Please try again.');
    } finally {
      setLoading(false);
      setLoadingMessage(null);
    }
  }, [invitations, company, user, resendCooldowns]);

  const cancelInvitation = useCallback(async (invitationId: string) => {
    // Show confirmation dialog
    Alert.alert(
      'Cancel Invitation',
      'Are you sure you want to cancel this invitation?',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Yes', 
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              setLoadingMessage('Cancelling invitation...');
              
              // Use the new secure RPC function instead of direct table access
              const { data, error } = await supabase
                .rpc('cancel_company_invitation', {
                  p_invitation_id: invitationId
                });
      
      if (error) throw error;
      
      // Refresh invitations list
      fetchInvitations();
      
      Alert.alert('Success', 'Invitation cancelled');
    } catch (error) {
      console.error('Error cancelling invitation:', error);
      Alert.alert('Error', 'Failed to cancel invitation');
    } finally {
      setLoading(false);
              setLoadingMessage(null);
            }
          }
        }
      ]
    );
  }, [company]);

  const updateMemberRole = useCallback(async () => {
    if (!selectedMember || !company) return;
    
    try {
      setLoading(true);
      
      // Check if trying to change the only owner
      if (selectedMember.role === 'owner') {
        const ownersCount = members.filter(m => m.role === 'owner').length;
        if (ownersCount <= 1 && selectedNewRole !== 'owner') {
          Alert.alert('Error', 'Cannot change the role of the only owner');
          return;
        }
      }
      
      const { error } = await supabase
        .from('company_members')
        .update({ role: selectedNewRole })
        .eq('id', selectedMember.id);
      
      if (error) throw error;
      
      // Refresh members list
      fetchTeamMembers();
      
      setRoleModalVisible(false);
      Alert.alert('Success', 'Member role updated');
    } catch (error) {
      console.error('Error updating member role:', error);
      Alert.alert('Error', 'Failed to update member role');
    } finally {
      setLoading(false);
    }
  }, [selectedMember, selectedNewRole, company, members]);

  const removeMember = useCallback(async (memberId: string, memberRole: string) => {
    // Check if trying to remove the only owner
    if (memberRole === 'owner') {
      const ownersCount = members.filter(m => m.role === 'owner').length;
      if (ownersCount <= 1) {
        Alert.alert('Error', 'Cannot remove the only owner');
        return;
      }
    }
    
      Alert.alert(
        'Confirm Removal',
        'Are you sure you want to remove this team member?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: async () => {
              setLoading(true);
              
            try {
              const { error } = await supabase
                .from('company_members')
                .delete()
                .eq('id', memberId);
              
              if (error) throw error;
              
              // Refresh members list
              fetchTeamMembers();
              
              Alert.alert('Success', 'Team member removed');
    } catch (error) {
      console.error('Error removing member:', error);
      Alert.alert('Error', 'Failed to remove team member');
            } finally {
      setLoading(false);
    }
          }
        }
      ]
    );
  }, [members]);

  // Determine if current user can manage roles
  const canManageRoles = ['owner', 'admin'].includes(currentUserRole);
  
  // Determine if current user can invite members
  const canInvite = ['owner', 'admin', 'manager'].includes(currentUserRole);

  const copyInviteLink = useCallback((link: string) => {
    try {
      // Ensure the link has a proper base URL
      let fullLink = link;
      if (!link.startsWith('http')) {
        const baseUrl = Platform.OS === 'web' 
          ? (typeof window !== 'undefined' && window.location ? window.location.origin : 'https://www.clientcomm.app')
          : 'https://www.clientcomm.app'; // Fallback for mobile
        
        // Handle both formats: just the token or the relative path
        if (link.startsWith('invite/')) {
          fullLink = `${baseUrl}/${link}`;
        } else {
          fullLink = `${baseUrl}/invite/${link}`;
        }
      }
      
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        navigator.clipboard.writeText(fullLink);
        Alert.alert('Success', 'Invitation link copied to clipboard');
      } else {
        Linking.canOpenURL('sms:').then(supported => {
          if (supported) {
            Alert.alert(
              'Share Invitation Link',
              'Would you like to share this invitation link via SMS?',
              [
                { text: 'Cancel', style: 'cancel' },
                { 
                  text: 'Share via SMS', 
                  onPress: () => {
                    Linking.openURL(`sms:?body=${encodeURIComponent(fullLink)}`);
                  } 
                }
              ]
            );
          } else {
            Alert.alert('Info', 'Copy this link manually: ' + fullLink);
          }
        });
      }
    } catch (err) {
      console.error('Failed to copy or share:', err);
      Alert.alert('Info', 'Copy this link manually: ' + link);
    }
  }, []);

  // Memoize member rendering to avoid recreating on every render
  const renderMember = useCallback((member: TeamMember) => (
    <Surface key={member.id} style={styles.memberCard} elevation={1}>
      <View style={styles.memberCardContent}>
        <View style={styles.memberInfo}>
          <Avatar.Text 
            size={40} 
            label={member.user_email ? member.user_email.substring(0, 2).toUpperCase() : '??'} 
            style={{ backgroundColor: appColors.primary }}
          />
          <View style={styles.memberDetails}>
            <Text 
              variant="titleMedium" 
              numberOfLines={1} 
              ellipsizeMode="tail"
              style={styles.emailText}
            >
              {member.user_email}
            </Text>
            <Chip 
              style={{ 
                backgroundColor: 
                  member.role === 'owner' ? '#FFCDD2' : 
                  member.role === 'admin' ? '#BBDEFB' : 
                  member.role === 'manager' ? '#C8E6C9' : '#E0E0E0'
              }}
              textStyle={{ color: '#333' }}
            >
              {member.role in ROLES ? ROLES[member.role as RoleType].label : member.role}
            </Chip>
          </View>
        </View>
        
        {canManageRoles && user?.id !== member.user_id && (
          <View style={styles.memberActions}>
            <IconButton
              icon="pencil"
              size={20}
              onPress={() => {
                setSelectedMember(member);
                setSelectedNewRole(member.role as RoleType);
                setRoleModalVisible(true);
              }}
              style={styles.compactButton}
            />
            <IconButton
              icon="delete"
              size={20}
              iconColor="#D32F2F"
              onPress={() => removeMember(member.id, member.role)}
              style={styles.compactButton}
            />
          </View>
        )}
      </View>
    </Surface>
  ), [canManageRoles, user?.id, removeMember]);

  // Memoize invitation rendering
  const renderInvitation = useCallback((invitation: Invitation) => {
    const handleCopyLink = () => {
      if (invitation.invitation_link) {
        copyInviteLink(invitation.invitation_link);
      } else if (invitation.id) {
        // Fallback if invitation_link isn't provided
        const baseUrl = Platform.OS === 'web' 
          ? (typeof window !== 'undefined' && window.location ? window.location.origin : 'https://www.clientcomm.app')
          : 'https://www.clientcomm.app';
        
        // Fetch token first if available
        supabase
          .from('company_invitations')
          .select('token')
          .eq('id', invitation.id)
          .single()
          .then(({ data, error }) => {
            if (error || !data) {
              Alert.alert('Error', 'Could not generate invitation link');
              return;
            }
            
            const inviteLink = `${baseUrl}/invite/${invitation.id}/${data.token}`;
            copyInviteLink(inviteLink);
          });
      }
    };
    
    // Get cooldown status for this invitation
    const cooldown = resendCooldowns[invitation.id] || 0;
    const canResend = cooldown <= 0;
    
    return (
      <Surface key={invitation.id} style={styles.inviteCard} elevation={1}>
      <View style={styles.inviteCardContent}>
        <View style={styles.inviteInfo}>
          <Avatar.Icon size={40} icon="email-outline" style={{ backgroundColor: '#E1BEE7' }} />
          <View style={styles.inviteDetails}>
              <Text 
                variant="titleMedium" 
                numberOfLines={1} 
                ellipsizeMode="tail"
                style={styles.emailText}
              >
                {invitation.email}
              </Text>
            <View style={styles.inviteStatusRow}>
              <Chip 
                style={{ backgroundColor: '#E1BEE7' }}
                textStyle={{ color: '#333' }}
              >
                  {invitation.role in ROLES ? ROLES[invitation.role as RoleType].label : invitation.role}
              </Chip>
              <Text variant="bodySmall" style={{ marginLeft: 8, color: '#757575' }}>
                Pending
              </Text>
            </View>
          </View>
        </View>
        
        <View style={styles.inviteActions}>
            <IconButton
              icon="send"
              size={20}
              iconColor={canResend ? "#1976D2" : "#BDBDBD"}
              disabled={!canResend}
              onPress={() => resendInvitation(invitation.id)}
              style={styles.compactButton}
            />
            {!canResend && (
              <Text variant="bodySmall" style={styles.cooldownText}>
                {cooldown}s
              </Text>
            )}
            <IconButton
              icon="content-copy"
              size={20}
              iconColor="#1976D2"
              onPress={handleCopyLink}
              style={styles.compactButton}
            />
          <IconButton
            icon="close"
            size={20}
            iconColor="#D32F2F"
              onPress={() => cancelInvitation(invitation.id)}
              style={styles.compactButton}
          />
        </View>
      </View>
    </Surface>
  );
  }, [copyInviteLink, cancelInvitation, resendCooldowns, resendInvitation]);

  // The Members section is memoized to prevent re-renders
  const MembersSection = useCallback(() => (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text variant="titleLarge">Members</Text>
            {canInvite && (
              <Button 
                mode="contained" 
                onPress={() => setInviteModalVisible(true)}
                icon="account-plus"
                style={{ backgroundColor: appColors.primary }}
              >
                Invite
              </Button>
            )}
          </View>
      <Divider style={{ marginVertical: 10 }} />
      
      {members.length === 0 ? (
              <Text style={styles.emptyText}>No team members found</Text>
      ) : (
        members.map(renderMember)
            )}
        </View>
  ), [members, canInvite, renderMember]);
        
  // The Invitations section is memoized
  const InvitationsSection = useCallback(() => (
    invitations.length > 0 && (
          <View style={styles.section}>
            <Text variant="titleLarge">Pending Invitations</Text>
        <Divider style={{ marginVertical: 10 }} />
        {invitations.map(renderInvitation)}
          </View>
    )
  ), [invitations, renderInvitation]);
        
  // The Roles section is memoized
  const RolesSection = useCallback(() => (
    <View style={styles.section}>
          <Text variant="titleLarge">Role Permissions</Text>
          <Divider style={{ marginVertical: 10 }} />
          
          {Object.entries(ROLES).map(([role, details]) => (
            <Surface key={role} style={styles.roleCard} elevation={1}>
              <View style={styles.roleHeader}>
                <Text variant="titleMedium">{details.label}</Text>
              </View>
              <Divider />
              <View style={styles.rolePermissions}>
                <Text variant="bodyMedium">{details.description}</Text>
                <View style={styles.permissionList}>
                  <View style={styles.permissionItem}>
                    <IconButton
                      icon={details.canInvite ? "check-circle" : "close-circle"}
                      size={16}
                      iconColor={details.canInvite ? "#4CAF50" : "#F44336"}
                    />
                    <Text>Invite team members</Text>
                  </View>
                  <View style={styles.permissionItem}>
                    <IconButton
                      icon={details.canManageRoles ? "check-circle" : "close-circle"}
                      size={16}
                      iconColor={details.canManageRoles ? "#4CAF50" : "#F44336"}
                    />
                    <Text>Manage member roles</Text>
                  </View>
                  <View style={styles.permissionItem}>
                    <IconButton
                      icon={details.canDeleteCompany ? "check-circle" : "close-circle"}
                      size={16}
                      iconColor={details.canDeleteCompany ? "#4CAF50" : "#F44336"}
                    />
                    <Text>Delete company</Text>
                  </View>
                </View>
              </View>
            </Surface>
          ))}
        </View>
  ), []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left" 
          onPress={() => router.back()}
          iconColor="#8F0B0B"
        />
        <Text variant="headlineMedium">Team Members</Text>
      </View>
      
      <ScrollView style={styles.content}>
        <MembersSection />
        <InvitationsSection />
        <RolesSection />
      </ScrollView>
      
      {/* Loading Overlay */}
      {loadingMessage && (
        <Portal>
          <View style={styles.loadingOverlay}>
            <Surface style={styles.loadingCard}>
              <ActivityIndicator size="large" color={appColors.primary} />
              <Text style={styles.loadingText}>{loadingMessage}</Text>
            </Surface>
          </View>
      </Portal>
      )}
      
      {/* Use the completely isolated InviteForm component */}
      <InviteForm
        visible={inviteModalVisible}
        onDismiss={() => setInviteModalVisible(false)}
        onSubmit={handleInviteSubmit}
        loading={loading}
      />
      
      {/* Role Edit Modal */}
      <Portal>
        <Modal
          visible={roleModalVisible}
          onDismiss={() => setRoleModalVisible(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Text variant="titleLarge" style={styles.modalTitle}>
            Change Role
          </Text>
          
          <Text variant="titleMedium" style={styles.modalSubtitle}>
            {selectedMember?.user_email}
          </Text>
          
          <Menu
            visible={roleEditMenuVisible}
            onDismiss={() => setRoleEditMenuVisible(false)}
            anchor={
              <Button 
                onPress={() => setRoleEditMenuVisible(true)} 
                mode="outlined"
                style={styles.roleButton}
              >
                Role: {ROLES[selectedNewRole].label}
              </Button>
            }
          >
            {Object.entries(ROLES).map(([key, value]) => (
              <Menu.Item
                key={key}
                onPress={() => {
                  setSelectedNewRole(key as RoleType);
                  setRoleEditMenuVisible(false);
                }}
                title={value.label}
              />
            ))}
          </Menu>
          
          <View style={styles.modalActions}>
            <Button 
              onPress={() => setRoleModalVisible(false)} 
              style={styles.modalButton}
            >
              Cancel
            </Button>
            <Button 
              mode="contained" 
              onPress={updateMemberRole} 
              loading={loading}
              disabled={loading}
              style={[styles.modalButton, { backgroundColor: appColors.primary }]}
            >
              Update Role
            </Button>
          </View>
        </Modal>
      </Portal>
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
    padding: 16,
    backgroundColor: '#fff',
    elevation: 2,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  memberCard: {
    marginBottom: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },
  memberCardContent: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  memberInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    width: '70%',
  },
  memberDetails: {
    marginLeft: 12,
    flex: 1,
    width: '100%',
    overflow: 'hidden',
  },
  memberActions: {
    flexDirection: 'row',
  },
  inviteCard: {
    marginBottom: 8,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F9F9F9',
  },
  inviteCardContent: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inviteInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    width: '70%',
  },
  inviteDetails: {
    marginLeft: 12,
    flex: 1,
    width: '100%',
    overflow: 'hidden',
  },
  inviteStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  emptyText: {
    textAlign: 'center',
    color: '#757575',
    marginTop: 16,
    marginBottom: 16,
  },
  modalContainer: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 8,
  },
  modalTitle: {
    marginBottom: 16,
    textAlign: 'center',
  },
  modalSubtitle: {
    marginBottom: 16,
    textAlign: 'center',
    color: '#757575',
  },
  roleButton: {
    marginBottom: 24,
    borderColor: '#8F0B0B',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    margin: 4,
  },
  rolesInfoSection: {
    marginBottom: 24,
  },
  roleCard: {
    marginBottom: 16,
    borderRadius: 8,
    overflow: 'hidden',
  },
  roleHeader: {
    padding: 16,
    backgroundColor: '#F5F5F5',
  },
  rolePermissions: {
    padding: 16,
  },
  permissionList: {
    marginTop: 8,
  },
  permissionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  inviteActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginLeft: 8,
  },
  cooldownText: {
    color: '#757575',
    marginRight: 4,
    minWidth: 28,
    textAlign: 'center',
    fontSize: 12,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingCard: {
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 200,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  compactButton: {
    margin: 0,
    padding: 2,
    marginHorizontal: 1,
  },
  emailText: {
    marginBottom: 4,
    width: '100%',
  },
}); 