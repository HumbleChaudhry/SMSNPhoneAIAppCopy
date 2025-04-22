import { useRouter } from 'expo-router';
import { useCompanyStore } from '../stores/CompanyStore';
import { useMessageStore } from '../stores/MessageStore';
import { useClientStore } from '../stores/ClientStore';
import { useSettingsStore } from '../stores/SettingsStore';
import { useGeneratorStore } from '../stores/GeneratorStore';
import { supabase } from '../../lib/supabase';
import { ToastAndroid, Platform, Alert } from 'react-native';

/**
 * Selects a company and stores it in the store and AsyncStorage
 */
export const selectCompany = async (companyId: string) => {
  try {
    console.log('Setting company:', companyId);
    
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
    
    // Set the company in the store
    await useCompanyStore.getState().setCompany(company);
    
    return true;
  } catch (error) {
    console.error('Error selecting company:', error);
    return false;
  }
}; 