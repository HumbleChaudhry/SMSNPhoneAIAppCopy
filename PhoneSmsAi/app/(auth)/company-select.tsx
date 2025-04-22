import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Text, Button, Surface, IconButton } from 'react-native-paper';
import { router } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { selectCompany } from '../../src/utils/companyUtils';

type Invitation = {
  id: string;
  company_id: string;
  role: string;
  company: {
    id: string;
    name: string;
  };
};

export default function CompanySelectScreen() {
  const { user } = useAuth();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchInvitations();
  }, []);

  const fetchInvitations = async () => {
    if (!user?.email) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('company_invitations')
        .select('id, company_id, role, company:companies(id, name)')
        .eq('email', user.email)
        .eq('status', 'pending');

      if (error) throw error;

      setInvitations(data || []);
    } catch (err) {
      console.error('Error fetching invitations:', err);
      setError('Failed to load company invitations');
    } finally {
      setLoading(false);
    }
  };

  const acceptInvitation = async (invitation: Invitation) => {
    try {
      setLoading(true);

      // Add user to company_members
      const { error: memberError } = await supabase
        .from('company_members')
        .insert({
          company_id: invitation.company_id,
          user_id: user?.id,
          role: invitation.role,
        });

      if (memberError) throw memberError;

      // Update invitation status
      const { error: invitationError } = await supabase
        .from('company_invitations')
        .update({ status: 'accepted' })
        .eq('id', invitation.id);

      if (invitationError) throw invitationError;

      // Select the company and navigate to main app
      await selectCompany(invitation.company_id);
      router.replace('/');
    } catch (err) {
      console.error('Error accepting invitation:', err);
      setError('Failed to join company');
      setLoading(false);
    }
  };

  const createNewCompany = () => {
    router.push('/auth/onboarding');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton icon="arrow-left" onPress={() => router.back()} />
        <Text style={styles.headerTitle}>Select Company</Text>
        <View style={{ width: 48 }} />
      </View>

      {error && (
        <Surface style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </Surface>
      )}

      <View style={styles.content}>
        <Text style={styles.title}>
          You've been invited to these companies:
        </Text>

        {invitations.length > 0 ? (
          <FlatList
            data={invitations}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <Surface style={styles.companyCard}>
                <View style={styles.companyInfo}>
                  <Text style={styles.companyName}>{item.company.name}</Text>
                  <Text style={styles.roleText}>Role: {item.role}</Text>
                </View>
                <Button
                  mode="contained"
                  style={styles.joinButton}
                  onPress={() => acceptInvitation(item)}
                >
                  Join
                </Button>
              </Surface>
            )}
          />
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No pending invitations found</Text>
          </View>
        )}

        <View style={styles.dividerContainer}>
          <View style={styles.divider} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.divider} />
        </View>

        <Button
          mode="outlined"
          style={styles.createButton}
          onPress={createNewCompany}
        >
          Create a new company
        </Button>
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
    paddingHorizontal: 8,
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 16,
    marginBottom: 16,
  },
  companyCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    elevation: 2,
  },
  companyInfo: {
    flex: 1,
  },
  companyName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  roleText: {
    fontSize: 14,
    color: '#666',
  },
  joinButton: {
    backgroundColor: '#8f0b0b',
  },
  errorContainer: {
    margin: 16,
    padding: 12,
    backgroundColor: '#ffebee',
    borderRadius: 8,
  },
  errorText: {
    color: '#d32f2f',
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    color: '#757575',
    fontSize: 16,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  dividerText: {
    marginHorizontal: 16,
    color: '#757575',
  },
  createButton: {
    marginTop: 8,
  },
});
