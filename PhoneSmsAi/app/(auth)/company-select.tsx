import React, { useEffect, useState, useCallback } from 'react';
import { View, FlatList, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Text, Card, Button, Divider, ActivityIndicator, Surface } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useCompanyStore } from '../../src/stores/CompanyStore';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { selectCompany } from '../../src/utils/companyUtils';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ReorderCompaniesSheet } from '../../src/components/ReorderCompaniesSheet';
import { useClientStore } from '../../src/stores/ClientStore';
import { useMessageStore } from '../../src/stores/MessageStore';

export default function CompanySelect() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { companies, fetchCompanies, loading: companiesLoading, setCompany } = useCompanyStore();
  const [reorderVisible, setReorderVisible] = useState(false);
  const { skipRefresh } = useLocalSearchParams();
  
  useEffect(() => {
    // Immediately force loading to false
    useCompanyStore.setState({ 
      loading: false, 
      companiesLoading: false 
    });
  }, []);

  useEffect(() => {
    // Only fetch on initial load
    if (!skipRefresh) {
      fetchCompanies();
      useCompanyStore.getState().loadCompanyOrder();
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      // Clean up all store states when this screen is focused, but don't show loading indicator
      useCompanyStore.setState({ company: null, loading: false });
      useClientStore.getState().clearClients();
      useMessageStore.getState().clearMessages();
      
      // Only fetch fresh data if we're NOT returning from dashboard (indicated by skipRefresh)
      if (!skipRefresh) {
        fetchCompanies();
        useCompanyStore.getState().loadCompanyOrder();
      }
    }, [skipRefresh])
  );

  const handleCompanySelect = async (companyId: string) => {
    const lastSelectedId = await AsyncStorage.getItem('lastSelectedCompanyId');
    if (lastSelectedId === companyId) {
      await AsyncStorage.removeItem('lastSelectedCompanyId');
    }
    
    await selectCompany(companyId, router);
  };

  const handleAddCompany = () => {
    router.push('/(auth)/company/register');
  };

  if (companiesLoading && !skipRefresh) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8F0B0B" />
        <Text style={styles.loadingText}>Loading your companies...</Text>
      </View>
    );
  }

  const renderCompanyItem = ({ item }) => (
    <Card 
      style={styles.card} 
      onPress={() => handleCompanySelect(item.id)}
    >
      <Card.Content>
        <View style={styles.companyHeader}>
          {item.logo ? (
            <Image source={{ uri: item.logo }} style={styles.logoPlaceholder} />
          ) : (
            <View style={styles.logoPlaceholder}>
              <Text style={styles.logoText}>
                {item.name.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.companyInfo}>
            <Text variant="titleMedium">{item.name}</Text>
            {item.phone && <Text variant="bodySmall">{item.phone}</Text>}
          </View>
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <Surface style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineMedium" style={styles.title}>Select a Company</Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          Welcome, {user?.email}
        </Text>
      </View>

      {companies.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text variant="bodyLarge" style={styles.emptyText}>
            You don't have any companies yet.
          </Text>
          <TouchableOpacity 
            style={styles.addCompanyButton} 
            onPress={handleAddCompany}
          >
            <Text style={{ color: '#8F0B0B' }}>
              Create a new company
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={companies}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={renderCompanyItem}
          ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
          ListFooterComponent={
            <View style={styles.footer}>
              <Button 
                mode="outlined" 
                onPress={handleAddCompany}
                style={styles.footerButton}
                icon="plus"
              >
                Add New Company
              </Button>
              
              <Button 
                mode="outlined" 
                onPress={() => setReorderVisible(true)}
                style={[styles.footerButton, { marginTop: 10 }]}
                icon="reorder-horizontal"
              >
                Reorder Companies
              </Button>
              
              <Divider style={styles.divider} />
              <Button 
                mode="text" 
                onPress={signOut}
                style={styles.footerButton}
                textColor="#666"
              >
                Sign Out
              </Button>
            </View>
          }
        />
      )}
      
      <ReorderCompaniesSheet
        visible={reorderVisible}
        onDismiss={() => setReorderVisible(false)}
      />
    </Surface>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 24,
    alignItems: 'center',
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    color: '#666',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 16,
    color: '#666',
  },
  listContent: {
    padding: 16,
  },
  card: {
    borderRadius: 12,
    elevation: 4,
  },
  companyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#8F0B0B',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  logoText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  companyInfo: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyText: {
    textAlign: 'center',
    marginBottom: 24,
    color: '#666',
  },
  addCompanyButton: {
    backgroundColor: '#8F0B0B',
  },
  footer: {
    marginTop: 24,
    alignItems: 'center',
  },
  footerButton: {
    marginVertical: 8,
    width: '100%',
  },
  divider: {
    width: '100%',
    marginVertical: 16,
  },
});
