import { useRouter } from 'expo-router';
import { useCompanyStore } from '../stores/CompanyStore';
import { useMessageStore } from '../stores/MessageStore';
import { useClientStore } from '../stores/ClientStore';
import { useSettingsStore } from '../stores/SettingsStore';
import { useGeneratorStore } from '../stores/GeneratorStore';
import { supabase } from '../../lib/supabase';
import { ToastAndroid, Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Function to get the CompanySwitchContext state setter without direct import
// This allows us to avoid circular imports
let companySwitchSetter: ((value: boolean) => void) | null = null;

// This function should be called from the component that uses the context
export const registerCompanySwitchSetter = (setter: (value: boolean) => void) => {
  companySwitchSetter = setter;
};

/**
 * Selects a company and stores it in the store and AsyncStorage
 */
export const selectCompany = async (companyId: string, router?: any) => {
  try {
    console.log('Setting company:', companyId);
    
    // Show company switching indicator if registered
    if (companySwitchSetter) {
      companySwitchSetter(true);
    }
    
    // Get company data from Supabase
    const { data: company, error } = await supabase
      .from('companies')
      .select('*')
      .eq('id', companyId)
      .single();
    
    if (error) {
      console.error('Error fetching company:', error);
      throw error;
    }
    
    if (!company) {
      console.error('Company not found:', companyId);
      throw new Error('Company not found');
    }
    
    // Store company in AsyncStorage FIRST - this is the most critical operation
    // This ensures persistence even if subsequent operations fail
    await AsyncStorage.setItem('SELECTED_COMPANY', JSON.stringify(company));
    console.log('Company stored in AsyncStorage:', company.name);
    
    // Update last used timestamp for this company
    await AsyncStorage.setItem('LAST_COMPANY_ACCESS_TIME', Date.now().toString());
    
    // Then set the company in the store
    await useCompanyStore.getState().setCompany(company);
    
    // Navigate to dashboard if router is provided
    if (router) {
      router.replace('/(app)/dashboard');
    }
    
    return true;
  } catch (error) {
    console.error('Error selecting company:', error);
    return false;
  } finally {
    // Immediately hide company switching indicator without delay
    if (companySwitchSetter) {
      companySwitchSetter(false);
    }
  }
}; 