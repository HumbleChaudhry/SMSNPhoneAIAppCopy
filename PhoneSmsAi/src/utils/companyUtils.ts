import { useRouter } from 'expo-router';
import { useCompanyStore } from '../stores/CompanyStore';
import { useMessageStore } from '../stores/MessageStore';
import { useClientStore } from '../stores/ClientStore';
import { useSettingsStore } from '../stores/SettingsStore';
import { useGeneratorStore } from '../stores/GeneratorStore';

export async function selectCompany(companyId: string, router: ReturnType<typeof useRouter>) {
  try {
    console.log('Starting company selection process for:', companyId);
    
    const companyStore = useCompanyStore.getState();
    const company = companyStore.companies.find(c => c.id === companyId);
    
    if (!company) {
      console.error('Company not found');
      return false;
    }
    
    // First, clear all stores to prevent showing incorrect data
    console.log('Clearing all stores');
    try {
      useMessageStore.getState().clearMessages();
    } catch (e) {
      console.error('Error clearing messages:', e);
    }
    
    try {
      useClientStore.getState().clearClients();
    } catch (e) {
      console.error('Error clearing clients:', e);
    }
    
    try {
      useSettingsStore.getState().clearSettings();
    } catch (e) {
      console.error('Error clearing settings:', e);
    }
    
    try {
      useGeneratorStore.getState().clearGenerators();
    } catch (e) {
      console.error('Error clearing generators:', e);
    }
    
    // Set the company after clearing stores
    console.log('Setting active company:', company.name);
    companyStore.setCompany(company);
    
    // Then fetch data for the selected company
    console.log('Fetching data for new company');
    
    // Use Promise.allSettled to handle partial failures
    const results = await Promise.allSettled([
      useMessageStore.getState().fetchMessages(100),
      useClientStore.getState().fetchClients(),
      useSettingsStore.getState().fetchSettings(company.id),
      useGeneratorStore.getState().fetchGenerators(company.id)
    ]);
    
    // Log results for debugging
    results.forEach((result, index) => {
      const operations = ['messages', 'clients', 'settings', 'generators'];
      if (result.status === 'fulfilled') {
        console.log(`Successfully fetched ${operations[index]}`);
      } else {
        console.error(`Failed to fetch ${operations[index]}:`, result.reason);
      }
    });
    
    // If we're coming from company-select, navigate to app
    // If we're using the header, just stay on current page
    try {
      // Simpler approach - just check if we're in the auth flow
      if (router.canGoBack()) {
        console.log('Staying on current page');
        // Just refresh clients and messages
        useClientStore.getState().fetchClients();
        useMessageStore.getState().fetchMessages(100);
      } else {
        console.log('Navigating to app home');
        router.replace('/(app)');
      }
    } catch (e) {
      console.error('Error handling navigation:', e);
      router.replace('/(app)');
    }
    
    return true;
  } catch (error) {
    console.error('Error in selectCompany:', error);
    return false;
  }
} 