import { create } from 'zustand';
import { supabase } from '../../lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMeetingsStore } from './MeetingsStore';
import { addMonths } from 'date-fns';
import { safeCreateCompany, ensureCompanyMembership } from '../services/company.service';
import { useToastStore } from '../components/Toast';

interface CompanyMetrics {
  clientCount: number;
  messageCount: number;
  generatorCount: number;
  // Add more metrics as needed
}

export interface Company {
  id: string;
  name: string;
  logo?: string;
  owner_id: string;
  status: 'active' | 'archived' | 'inactive' | 'pending';
  created_at: string;
  updated_at: string;
  phone?: string;
  email?: string;
  address?: string;
  business_hours?: any;
  service_area?: string;
  metrics: CompanyMetrics;
  settings: Record<string, any>;
  archived_at?: string;
  archived_reason?: string;
  knowledge?: any;
  service_areas?: any[];
  city: string;
  region?: string;
  country: string;
  subscription_tier: string;
  total_unread_count?: number;
  twilio_phone_number?: string;
  verification_status?: 'pending' | 'verified' | 'rejected';
  verification_details?: {
    verified_at?: string;
    verification_method?: string;
    verification_error?: string;
  };
}

interface CompanyState {
  company: Company | null;
  companies: Company[];
  companyLoading: boolean;
  loading: boolean;
  error: string | null;
  lastUpdated: number;
  setCompany: (company: Company | null) => Promise<void>;
  setCompanies: (companies: Company[]) => void;
  fetchCompanies: () => Promise<void>;
  loadCompanyOrder: () => Promise<void>;
  archiveCompany: (id: string, reason: string) => Promise<void>;
  createCompany: (data: Partial<Company>) => Promise<any>;
  updateCompany: (id: string, updates: Partial<Company>) => Promise<void>;
  refreshMetrics: (companyId: string) => Promise<void>;
  updateMetrics: (metrics: CompanyMetrics) => void;
  addCompany: (company: Omit<Company, 'id' | 'created_at'>) => Promise<Company | null>;
  deleteCompany: (id: string) => Promise<void>;
  loadCompany: () => Promise<void>;
  refreshCompany: (id: string) => Promise<Company | null>;
}

export const useCompanyStore = create<CompanyState>((set, get) => ({
  company: null,
  companies: [],
  companyLoading: false,
  loading: false,
  error: null,
  lastUpdated: 0,

  setCompany: async (company) => {
    try {
      if (company) {
        await AsyncStorage.setItem('SELECTED_COMPANY', JSON.stringify(company));
        
        // Preload meetings data for the next 3 months
        const startDate = new Date();
        const endDate = addMonths(startDate, 3);
        const { fetchMeetings, subscribeToMeetings } = useMeetingsStore.getState();
        
        // Start subscription first
        subscribeToMeetings(company.id);
        // Then fetch initial data
        await fetchMeetings(company.id, startDate, endDate);
      } else {
        await AsyncStorage.removeItem('SELECTED_COMPANY');
        // Cleanup meetings data when company is unselected
        const { unsubscribeFromMeetings } = useMeetingsStore.getState();
        unsubscribeFromMeetings();
      }
      set({ company });
    } catch (error) {
      console.error('Error setting company:', error);
      if (error instanceof Error) {
        set({ error: error.message });
      }
    }
  },
  
  setCompanies: (companies) => {
    set({ companies });
  },

  fetchCompanies: async () => {
    try {
      set({ loading: true, error: null });
      
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .order('name');
        
      if (error) throw error;
      
      // Try to apply saved order if it exists
      const savedOrderString = await AsyncStorage.getItem('companyOrder');
      if (savedOrderString) {
        try {
          const savedOrder = JSON.parse(savedOrderString);
          if (Array.isArray(savedOrder) && savedOrder.length > 0) {
            // Create a copy of the data array to sort
            const orderedCompanies = [...data];
            
            // Sort companies based on the saved order
            orderedCompanies.sort((a, b) => {
              const aIndex = savedOrder.indexOf(a.id);
              const bIndex = savedOrder.indexOf(b.id);
              
              // If both are in the saved order, sort by their order
              if (aIndex >= 0 && bIndex >= 0) {
                return aIndex - bIndex;
              }
              
              // If only one is in the saved order, prioritize it
              if (aIndex >= 0) return -1;
              if (bIndex >= 0) return 1;
              
              // If neither is in the saved order, maintain original order
              return 0;
            });
            
            set({ companies: orderedCompanies, loading: false, lastUpdated: Date.now() });
            return;
          }
        } catch (e) {
          console.error('Error applying saved company order:', e);
        }
      }
      
      set({ companies: data, loading: false, lastUpdated: Date.now() });
      
    } catch (error) {
      console.error('Error fetching companies:', error);
      if (error instanceof Error) {
        set({ error: error.message, loading: false });
      }
    }
  },
  
  loadCompanyOrder: async () => {
    try {
      const savedOrderString = await AsyncStorage.getItem('companyOrder');
      if (savedOrderString) {
        const savedOrder = JSON.parse(savedOrderString);
        const { companies } = get();
        
        if (Array.isArray(savedOrder) && companies.length > 0) {
          // Create a copy of the companies array to sort
          const orderedCompanies = [...companies];
          
          // Sort companies based on the saved order
          orderedCompanies.sort((a, b) => {
            const aIndex = savedOrder.indexOf(a.id);
            const bIndex = savedOrder.indexOf(b.id);
            
            // If both are in the saved order, sort by their order
            if (aIndex >= 0 && bIndex >= 0) {
              return aIndex - bIndex;
            }
            
            // If only one is in the saved order, prioritize it
            if (aIndex >= 0) return -1;
            if (bIndex >= 0) return 1;
            
            // If neither is in the saved order, maintain original order
            return 0;
          });
          
          set({ companies: orderedCompanies });
        }
      }
    } catch (error) {
      console.error('Error loading company order:', error);
      if (error instanceof Error) {
        set({ error: error.message });
      }
    }
  },

  createCompany: async (data) => {
    set({ loading: true, error: null });
    try {
      // Use the safer company creation method that handles duplicate memberships
      const company = await safeCreateCompany(data);
      
      if (!company) {
        throw new Error('Failed to create company');
      }
      
      // Get current state
      const { companies } = get();
      
      // Add the new company to the list
      const updatedCompanies = [...companies, company];
      set({ 
        companies: updatedCompanies, 
        loading: false, 
        lastUpdated: Date.now() 
      });
      
      // Show success toast notification
      useToastStore.getState().show({
        message: `${company.name} created successfully!`,
        type: 'success',
        duration: 3000
      });
      
      return company;
    } catch (error) {
      console.error('Error creating company:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error creating company';
      set({ 
        error: errorMessage, 
        loading: false 
      });
      
      // Show error toast
      useToastStore.getState().show({
        message: errorMessage,
        type: 'error',
        duration: 3000
      });
      
      return null;
    }
  },

  updateCompany: async (id, updates) => {
    try {
      const { data, error } = await supabase
        .from('companies')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();
      
      if (error) throw error;
      
      if (data) {
        set((state) => ({
          ...state,
          company: {
            ...state.company,
            ...data
          } as Company
        }));
      }
    } catch (error) {
      console.error('Error updating company:', error);
      if (error instanceof Error) {
        set({ error: error.message });
      }
      throw error;
    }
  },

  archiveCompany: async (id, reason) => {
    set({ loading: true, error: null });
    try {
      const { error } = await supabase
        .from('companies')
        .update({
          status: 'archived',
          archived_at: new Date().toISOString(),
          archived_reason: reason,
        })
        .eq('id', id);

      if (error) throw error;

      const { company } = get();
      if (company?.id === id) {
        set({ company: null });
      }

      await get().fetchCompanies();
    } catch (error) {
      console.error('Error archiving company:', error);
      if (error instanceof Error) {
        set({ 
          error: error.message,
          loading: false 
        });
      }
    }
  },

  refreshMetrics: async (companyId) => {
    try {
      // Get counts from related tables
      const [
        { count: clientCount },
        { count: messageCount },
        { count: generatorCount },
      ] = await Promise.all([
        supabase
          .from('clients')
          .select('id', { count: 'exact' })
          .eq('company_id', companyId),
        supabase
          .from('messages')
          .select('id', { count: 'exact' })
          .eq('company_id', companyId),
        supabase
          .from('generators')
          .select('id', { count: 'exact' })
          .eq('company_id', companyId),
      ]);

      // Update company metrics
      await supabase
        .from('companies')
        .update({
          metrics: {
            clientCount,
            messageCount,
            generatorCount,
            lastUpdated: new Date().toISOString(),
          },
        })
        .eq('id', companyId);

      await get().fetchCompanies();
    } catch (error) {
      console.error('Failed to refresh metrics:', error);
      if (error instanceof Error) {
        set({ error: error.message });
      }
    }
  },

  updateMetrics: (metrics) => 
    set((state) => ({
      company: state.company 
        ? { ...state.company, metrics }
        : null
    })),

  addCompany: async (company) => {
    try {
      set({ loading: true, error: null });
      const { data, error } = await supabase
        .from('companies')
        .insert([company])
        .select()
        .single();

      if (error) throw error;
      
      set(state => ({
        companies: [data, ...state.companies],
        loading: false,
        lastUpdated: Date.now()
      }));
      
      return data;
    } catch (error) {
      console.error('Error adding company:', error);
      if (error instanceof Error) {
        set({
          error: error.message,
          loading: false
        });
      }
      return null;
    }
  },

  deleteCompany: async (id) => {
    try {
      set({ loading: true, error: null });
      const { error } = await supabase
        .from('companies')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      const updatedCompanies = get().companies.filter(c => c.id !== id);
      const currentCompany = get().company;
      
      set({ 
        companies: updatedCompanies, 
        // If we deleted the current company, set it to null
        company: currentCompany && currentCompany.id === id ? null : currentCompany,
        loading: false,
        lastUpdated: Date.now()
      });
    } catch (error) {
      console.error('Error deleting company:', error);
      if (error instanceof Error) {
        set({
          error: error.message,
          loading: false
        });
      }
    }
  },

  loadCompany: async () => {
    set({ companyLoading: true });
    try {
      const storedCompany = await AsyncStorage.getItem('SELECTED_COMPANY');
      if (storedCompany) {
        const parsedCompany = JSON.parse(storedCompany);
        if (parsedCompany?.id) {
          console.log('Found stored company:', parsedCompany.name);
          
          // Verify the company still exists and is accessible
          const { data: latestCompany, error } = await supabase
            .from('companies')
            .select('*')
            .eq('id', parsedCompany.id)
            .single();
            
          if (error) {
            console.error('Error fetching stored company:', error);
            // Company might have been deleted or user lost access
            await AsyncStorage.removeItem('SELECTED_COMPANY');
            set({ company: null, companyLoading: false });
            return;
          }
          
          // Update with latest company data from the server
          set({ company: latestCompany });
          
          // Also update the stored company with fresh data
          await AsyncStorage.setItem('SELECTED_COMPANY', JSON.stringify(latestCompany));
          
          // Preload meetings data for the next 3 months
          const startDate = new Date();
          const endDate = addMonths(startDate, 3);
          const { fetchMeetings, subscribeToMeetings } = useMeetingsStore.getState();
          
          // Start subscription first
          subscribeToMeetings(latestCompany.id);
          // Then fetch initial data
          await fetchMeetings(latestCompany.id, startDate, endDate);
        }
      }
    } catch (error) {
      console.error('Error loading company:', error);
      if (error instanceof Error) {
        set({ error: error.message });
      }
    } finally {
      set({ companyLoading: false });
    }
  },

  refreshCompany: async (id) => {
    try {
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) throw error;
      
      if (data) {
        set((state) => ({
          ...state,
          company: data as Company
        }));
        return data as Company;
      }
      return null;
    } catch (error) {
      console.error('Error refreshing company:', error);
      if (error instanceof Error) {
        set({ error: error.message });
      }
      throw error;
    }
  },
})); 