import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, FlatList, Platform, Linking } from 'react-native';
import { Text, Button, List, Surface, IconButton, Portal, Modal, TextInput, Menu, Divider, Avatar, Chip, useTheme } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useCompanyStore } from '../../src/stores/CompanyStore';
import { useAuth } from '../../contexts/AuthContext';
import { appColors } from '../../src/theme';

// Define roles with their permissions
type RoleType = 'owner' | 'admin' | 'manager' | 'member';

type RoleInfo = {
  label: string;
  canInvite: boolean;
  canManageRoles: boolean;
  canDeleteCompany: boolean;
  description: string;
};

const ROLES: Record<RoleType, RoleInfo> = {
  owner: {
    label: 'Owner',
    canInvite: true,
    canManageRoles: true,
    canDeleteCompany: true,
    description: 'Full access to all features and company settings'
  },
  admin: {
    label: 'Admin',
    canInvite: true,
    canManageRoles: true,
    canDeleteCompany: false,
    description: 'Can manage team members and access most settings'
  },
  manager: {
    label: 'Manager',
    canInvite: true,
    canManageRoles: false,
    canDeleteCompany: false,
    description: 'Can invite members and manage daily operations'
  },
  member: {
    label: 'Member',
    canInvite: false,
    canManageRoles: false,
    canDeleteCompany: false,
    description: 'Basic access to messaging and clients'
  }
};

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
  const [loading, setLoading] = useState(true);
  const [inviteModalVisible, setInviteModalVisible] = useState(false);
  const [roleModalVisible, setRoleModalVisible] = useState(false);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  
  // Form data for invitations
  const [inviteForm, setInviteForm] = useState({
    email: '',
    name: '',
    role: 'member' as RoleType,
  });

  // State for role selection menu
  const [roleMenuVisible, setRoleMenuVisible] = useState(false);
  const [roleEditMenuVisible, setRoleEditMenuVisible] = useState(false);
  const [selectedNewRole, setSelectedNewRole] = useState<RoleType>('member');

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

  const sendInvitation = async () => {
    if (!company || !user) return;
    
    if (!inviteForm.email.trim()) {
      Alert.alert('Error', 'Email is required');
      return;
    }
    
    try {
      setLoading(true);
      
      // Prepare invitation details but don't create it in the database yet
      const emailToInvite = inviteForm.email.trim();
      const roleName = inviteForm.role;
      const message = inviteForm.name.trim() || null;
      
      // First try to send the email to ensure it works before creating the invitation
      // Generate a temporary token for testing the email
      const tempToken = Math.random().toString(36).substring(2, 15);
      const tempInvitationId = Math.random().toString(36).substring(2, 15);
      
      // Generate a temporary invitation link for the email test
      const baseUrl = Platform.OS === 'web' 
        ? (typeof window !== 'undefined' && window.location ? window.location.origin : 'https://app.clientcomm.com')
        : 'https://app.clientcomm.com'; // Fallback for mobile
      const tempInviteLink = `${baseUrl}/invite/${tempInvitationId}/${tempToken}`;
      
      try {
        // Test if the email works first
        const emailResult = await sendInvitationEmail({
          email: emailToInvite,
          inviteLink: tempInviteLink,
          companyName: company.name,
          inviterEmail: user.email || 'noreply@clientcomm.com'
        });
        
        // If email was successful, now create the real invitation in the database
        if (emailResult && emailResult.success) {
          // Now call the RPC function to create the invitation in the database
          const { data, error } = await supabase.rpc('send_company_invitation', {
            p_company_id: company.id,
            p_email: emailToInvite,
            p_role: roleName,
            p_message: message
          });
          
          if (error) {
            throw error;
          }
          
          if (data) {
            // The function returns a JSON object with all invitation details
            const inviteData = data;
            const invitationId = inviteData.invitation_id;
            const token = inviteData.token;
            
            // Generate the real invitation link
            const realInviteLink = `${baseUrl}/invite/${invitationId}/${token}`;
            
            // Now send the real email with the correct link
            await sendInvitationEmail({
              email: emailToInvite,
              inviteLink: realInviteLink,
              companyName: company.name,
              inviterEmail: user.email || 'noreply@clientcomm.com'
            });
            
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
            
            // Refresh invitations list
            fetchInvitations();
            
            // Reset form
            setInviteForm({
              email: '',
              name: '',
              role: 'member',
            });
            
            setInviteModalVisible(false);
          }
        } else {
          // Email test failed
          throw new Error("Failed to send test email");
        }
      } catch (emailError) {
        console.error('Error testing email sending:', emailError);
        
        // Show alert about email failure but don't create invitation
        Alert.alert(
          'Email Error',
          `We couldn't verify that emails can be sent to ${emailToInvite}. Invitation was not created. Please try again or contact support.`,
          [{ text: 'OK' }]
        );
      }
    } catch (error: any) {
      console.error('Error sending invitation:', error);
      // Check for specific error messages
      if (error.message?.includes('permission')) {
        Alert.alert('Error', 'You do not have permission to invite users');
      } else {
        Alert.alert('Error', 'Failed to send invitation. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Function to send invitation email using the Edge Function
  const sendInvitationEmail = async ({ 
    email, 
    inviteLink, 
    companyName, 
    inviterEmail 
  }: { 
    email: string; 
    inviteLink: string; 
    companyName: string; 
    inviterEmail: string;
  }) => {
    // Call the Supabase Edge Function directly
    try {
      console.log('Sending invitation email via Edge Function:', { email, inviteLink });
      
      const { data, error } = await supabase.functions.invoke('send-invite-email', {
        body: {
          email,
          invitation_link: inviteLink,
          company_name: companyName,
          inviter_email: inviterEmail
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

  const cancelInvitation = async (invitationId: string) => {
    try {
      setLoading(true);
      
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
    }
  };

  const updateMemberRole = async () => {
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
  };

  const removeMember = async (memberId: string, memberRole: string) => {
    // Check if trying to remove the only owner
    if (memberRole === 'owner') {
      const ownersCount = members.filter(m => m.role === 'owner').length;
      if (ownersCount <= 1) {
        Alert.alert('Error', 'Cannot remove the only owner');
        return;
      }
    }
    
    try {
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
              
              const { error } = await supabase
                .from('company_members')
                .delete()
                .eq('id', memberId);
              
              if (error) throw error;
              
              // Refresh members list
              fetchTeamMembers();
              
              Alert.alert('Success', 'Team member removed');
              setLoading(false);
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error removing member:', error);
      Alert.alert('Error', 'Failed to remove team member');
      setLoading(false);
    }
  };

  // Determine if current user can manage roles
  const canManageRoles = ['owner', 'admin'].includes(currentUserRole);
  
  // Determine if current user can invite members
  const canInvite = ['owner', 'admin', 'manager'].includes(currentUserRole);

  const copyInviteLink = (link: string) => {
    try {
      // Ensure the link has a proper base URL
      let fullLink = link;
      if (!link.startsWith('http')) {
        const baseUrl = Platform.OS === 'web' 
          ? (typeof window !== 'undefined' && window.location ? window.location.origin : 'https://app.clientcomm.com')
          : 'https://app.clientcomm.com'; // Fallback for mobile
        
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
  };

  const renderMemberItem = ({ item }: { item: TeamMember }) => (
    <Surface style={styles.memberCard} elevation={1}>
      <View style={styles.memberCardContent}>
        <View style={styles.memberInfo}>
          <Avatar.Text 
            size={40} 
            label={item.user_email ? item.user_email.substring(0, 2).toUpperCase() : '??'} 
            style={{ backgroundColor: appColors.primary }}
          />
          <View style={styles.memberDetails}>
            <Text variant="titleMedium">{item.user_email}</Text>
            <Chip 
              style={{ 
                backgroundColor: 
                  item.role === 'owner' ? '#FFCDD2' : 
                  item.role === 'admin' ? '#BBDEFB' : 
                  item.role === 'manager' ? '#C8E6C9' : '#E0E0E0'
              }}
              textStyle={{ color: '#333' }}
            >
              {item.role in ROLES ? ROLES[item.role as RoleType].label : item.role}
            </Chip>
          </View>
        </View>
        
        {canManageRoles && user?.id !== item.user_id && (
          <View style={styles.memberActions}>
            <IconButton
              icon="pencil"
              size={20}
              onPress={() => {
                setSelectedMember(item);
                setSelectedNewRole(item.role as RoleType);
                setRoleModalVisible(true);
              }}
            />
            <IconButton
              icon="delete"
              size={20}
              iconColor="#D32F2F"
              onPress={() => removeMember(item.id, item.role)}
            />
          </View>
        )}
      </View>
    </Surface>
  );

  const renderInvitationItem = ({ item }: { item: Invitation }) => {
    // Generate a proper invitation link if one doesn't exist
    const handleCopyLink = () => {
      if (item.invitation_link) {
        copyInviteLink(item.invitation_link);
      } else if (item.id) {
        // Fallback if invitation_link isn't provided
        const baseUrl = Platform.OS === 'web' 
          ? (typeof window !== 'undefined' && window.location ? window.location.origin : 'https://app.clientcomm.com')
          : 'https://app.clientcomm.com';
        
        // Fetch token first if available
        supabase
          .from('company_invitations')
          .select('token')
          .eq('id', item.id)
          .single()
          .then(({ data, error }) => {
            if (error || !data) {
              Alert.alert('Error', 'Could not generate invitation link');
              return;
            }
            
            const inviteLink = `${baseUrl}/invite/${item.id}/${data.token}`;
            copyInviteLink(inviteLink);
          });
      }
    };
    
    return (
    <Surface style={styles.inviteCard} elevation={1}>
      <View style={styles.inviteCardContent}>
        <View style={styles.inviteInfo}>
          <Avatar.Icon size={40} icon="email-outline" style={{ backgroundColor: '#E1BEE7' }} />
          <View style={styles.inviteDetails}>
            <Text variant="titleMedium">{item.email}</Text>
            <View style={styles.inviteStatusRow}>
              <Chip 
                style={{ backgroundColor: '#E1BEE7' }}
                textStyle={{ color: '#333' }}
              >
                {item.role in ROLES ? ROLES[item.role as RoleType].label : item.role}
              </Chip>
              <Text variant="bodySmall" style={{ marginLeft: 8, color: '#757575' }}>
                Pending
              </Text>
            </View>
          </View>
        </View>
        
        <View style={styles.inviteActions}>
            <IconButton
              icon="content-copy"
              size={20}
              iconColor="#1976D2"
              onPress={handleCopyLink}
            />
          <IconButton
            icon="close"
            size={20}
            iconColor="#D32F2F"
            onPress={() => cancelInvitation(item.id)}
          />
        </View>
      </View>
    </Surface>
  );
  };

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
          
          <FlatList
            data={members}
            renderItem={renderMemberItem}
            keyExtractor={item => item.id}
            scrollEnabled={false}
            ListEmptyComponent={() => (
              <Text style={styles.emptyText}>No team members found</Text>
            )}
          />
        </View>
        
        {invitations.length > 0 && (
          <View style={styles.section}>
            <Text variant="titleLarge">Pending Invitations</Text>
            
            <FlatList
              data={invitations}
              renderItem={renderInvitationItem}
              keyExtractor={item => item.id}
              scrollEnabled={false}
              ListEmptyComponent={() => (
                <Text style={styles.emptyText}>No pending invitations</Text>
              )}
            />
          </View>
        )}
        
        <View style={styles.rolesInfoSection}>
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
      </ScrollView>
      
      {/* Invite Modal */}
      <Portal>
        <Modal
          visible={inviteModalVisible}
          onDismiss={() => setInviteModalVisible(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Text variant="titleLarge" style={styles.modalTitle}>Invite Team Member</Text>
          
          <TextInput
            label="Email"
            value={inviteForm.email}
            onChangeText={(text) => setInviteForm(prev => ({ ...prev, email: text }))}
            style={styles.input}
            mode="outlined"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          
          <TextInput
            label="Name (optional)"
            value={inviteForm.name}
            onChangeText={(text) => setInviteForm(prev => ({ ...prev, name: text }))}
            style={styles.input}
            mode="outlined"
          />
          
          <Menu
            visible={roleMenuVisible}
            onDismiss={() => setRoleMenuVisible(false)}
            anchor={
              <Button 
                onPress={() => setRoleMenuVisible(true)} 
                mode="outlined"
                style={styles.roleButton}
              >
                Role: {ROLES[inviteForm.role].label}
              </Button>
            }
          >
            {Object.entries(ROLES).map(([key, value]) => (
              <Menu.Item
                key={key}
                onPress={() => {
                  setInviteForm(prev => ({ ...prev, role: key as RoleType }));
                  setRoleMenuVisible(false);
                }}
                title={value.label}
              />
            ))}
          </Menu>
          
          <View style={styles.modalActions}>
            <Button 
              onPress={() => setInviteModalVisible(false)} 
              style={styles.modalButton}
            >
              Cancel
            </Button>
            <Button 
              mode="contained" 
              onPress={sendInvitation} 
              loading={loading}
              disabled={loading}
              style={[styles.modalButton, { backgroundColor: appColors.primary }]}
            >
              Send Invitation
            </Button>
          </View>
        </Modal>
      </Portal>
      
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
  },
  memberDetails: {
    marginLeft: 12,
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
  },
  inviteDetails: {
    marginLeft: 12,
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
  input: {
    marginBottom: 16,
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
  },
}); 