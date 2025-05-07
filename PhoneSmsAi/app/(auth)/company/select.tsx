import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
} from 'react-native';
import {
  Text,
  Card,
  Button,
  Divider,
  ActivityIndicator,
  Surface,
  IconButton,
} from 'react-native-paper';
import { useRouter, useLocalSearchParams, usePathname } from 'expo-router';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { useAuth } from '../../../contexts/AuthContext';
import { supabase } from '../../../lib/supabase';
import { selectCompany } from '../../../src/utils/companyUtils';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ReorderCompaniesSheet } from '../../../src/components/ReorderCompaniesSheet';
import { useClientStore } from '../../../src/stores/ClientStore';
import { useMessageStore } from '../../../src/stores/MessageStore';
import { MessageSquareText } from 'lucide-react-native';

export default function CompanySelect() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { companies, fetchCompanies, companyLoading, loading, setCompany, company } =
    useCompanyStore();
  const [reorderVisible, setReorderVisible] = useState(false);
  const { skipRefresh } = useLocalSearchParams();
  const [initialCheckDone, setInitialCheckDone] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const navigationExecutedRef = useRef(false);

  // Check for stored company on mount
  useEffect(() => {
    async function checkStoredCompany() {
      try {
        // Check for a stored company - only redirect if we need to
        const companyData = await AsyncStorage.getItem('SELECTED_COMPANY');
        
        // Only redirect if we're actually on the company select screen
        // This prevents redundant navigations
        if (companyData && !skipRefresh && !navigationExecutedRef.current && pathname === '/(auth)/company/select') {
          // Prevent duplicate navigation
          navigationExecutedRef.current = true;
          
          // We found a company, redirect to dashboard
          const parsedCompany = JSON.parse(companyData);
          console.log('*** SELECT SCREEN: Found stored company, redirecting to dashboard:', parsedCompany.name);
          
          // Set it in the store
          await setCompany(parsedCompany);
          
          // Navigate to dashboard with a single call
          router.replace('/(app)/dashboard');
          return;
        } else if (companyData && !skipRefresh && !navigationExecutedRef.current) {
          // Just load the company without redirecting if we're not on company select
          navigationExecutedRef.current = true;
          const parsedCompany = JSON.parse(companyData);
          console.log('*** SELECT SCREEN: Found stored company, loading silently:', parsedCompany.name);
          await setCompany(parsedCompany);
        }
      } catch (error) {
        console.error('Error checking stored company in select screen:', error);
      } finally {
        // Force loading states to false
        useCompanyStore.setState({
          loading: false,
          companyLoading: false,
        });
        
        // Only fetch companies if we're staying on this screen
        if (!skipRefresh) {
          fetchCompanies();
          useCompanyStore.getState().loadCompanyOrder();
        }
        
        setInitialCheckDone(true);
        setInitialLoading(false);
      }
    }
    
    checkStoredCompany();
  }, []);

  // Show loading indicator while initial check is in progress
  if (initialLoading) {
    return (
      <View style={styles.loadingContainer}>
        {/* ClientComm Logo */}
        <View style={styles.logoContainer}>
          <MessageSquareText color="#8F0B0B" size={60} />
          <Text style={styles.clientCommLogoText}>
            Client<Text style={styles.commText}>Comm</Text>
          </Text>
        </View>
      </View>
    );
  }

  const handleCompanySelect = async (companyId: string) => {
    const lastSelectedId = await AsyncStorage.getItem('lastSelectedCompanyId');
    if (lastSelectedId === companyId) {
      await AsyncStorage.removeItem('lastSelectedCompanyId');
    }

    // Navigate to dashboard through selectCompany
    await selectCompany(companyId, router);
  };

  const handleAddCompany = () => {
    router.push('/(auth)/company/register');
  };

  const navigateToSettings = () => {
    router.push('/app-settings');
  };

  if ((loading || companyLoading) && !skipRefresh) {
    return (
      <View style={styles.loadingContainer}>
        {/* ClientComm Logo */}
        <View style={styles.logoContainer}>
          <MessageSquareText color="#8F0B0B" size={60} />
          <Text style={styles.clientCommLogoText}>
            Client<Text style={styles.commText}>Comm</Text>
          </Text>
        </View>
      </View>
    );
  }

  const renderCompanyItem = ({ item }: { item: any }) => (
    <Card style={styles.card} onPress={() => handleCompanySelect(item.id)}>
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
            {item.twilio_phone_number && <Text variant="bodySmall">{item.twilio_phone_number}</Text>}
          </View>
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <Surface style={styles.container}>
      <View style={styles.header}>
        <IconButton
          icon="account-circle"
          size={28}
          iconColor="#8F0B0B"
          onPress={navigateToSettings}
          style={styles.profileIcon}
        />
        <Text variant="headlineMedium" style={styles.title}>
          Select a Company
        </Text>
        <View style={{ width: 40 }}>
          {/* Empty placeholder - DO NOT PUT TEXT HERE */}
        </View>
      </View>

      {companies.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text variant="bodyLarge" style={styles.emptyText}>
            You don't have any companies yet.
          </Text>
          <Button
            mode="contained"
            onPress={handleAddCompany}
            style={styles.createButton}
            icon="plus"
          >
            Create a new company
          </Button>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profileIcon: {
    margin: 0,
  },
  title: {
    fontWeight: 'bold',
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
  createButton: {
    backgroundColor: '#8F0B0B',
    marginTop: 16,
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
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  clientCommLogoText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 12,
  },
  commText: {
    color: '#8F0B0B',
    fontWeight: 'bold',
  },
  loader: {
    marginTop: 20,
  },
});
