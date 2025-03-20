import { useRouter } from 'expo-router';
import { useCompanyStore } from '../stores/CompanyStore';
import { useMessageStore } from '../stores/MessageStore';
import { useClientStore } from '../stores/ClientStore';
import { useSettingsStore } from '../stores/SettingsStore';
import { useGeneratorStore } from '../stores/GeneratorStore';
import { supabase } from '../../lib/supabase';
import { ToastAndroid, Platform, Alert } from 'react-native';

export const selectCompany = async (companyId: string, router: any) => {
  try {
    // Use companyLoading instead of loading
    useCompanyStore.setState({ companyLoading: true });
    
    // Get company data
    const { data: company, error } = await supabase
      .from('companies')
      .select('*')
      .eq('id', companyId)
      .single();
      
    if (error) throw error;
    
    // Set company in store
    useCompanyStore.setState({ 
      company, 
      lastUpdated: Date.now() 
    });
    
    // Navigate to the dashboard tab which is set as initialRouteName
    router.replace('/(app)/dashboard');
    
    // Refresh data in the background after navigation
    setTimeout(() => {
      useClientStore.getState().fetchClients();
      useMessageStore.getState().fetchMessages();
      
      // Clear loading after data is fetched
      setTimeout(() => {
        useCompanyStore.setState({ companyLoading: false });
      }, 500);
    }, 300);
  } catch (error) {
    console.error('Error selecting company:', error);
    useCompanyStore.setState({ companyLoading: false });
    
    // Show error message
    if (Platform.OS === 'android') {
      ToastAndroid.show('Failed to select company', ToastAndroid.SHORT);
    } else {
      Alert.alert('Error', 'Failed to select company');
    }
  }
}; 