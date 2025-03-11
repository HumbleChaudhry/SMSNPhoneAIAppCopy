import { create } from 'zustand';
import { supabase } from '../../lib/supabase';

interface CompanyMetrics {
  clientCount: number;
  messageCount: number;
  generatorCount: number;
  // Add more metrics as needed
}

export interface Company {
  id: string;
  name: string;
  status: 'active' | 'archived';
  phone?: string;
  email?: string;
  address?: string;
  business_hours?: string;
  service_area?: string;
  metrics: CompanyMetrics;
  settings: Record<string, any>;
  created_at: string;
  archived_at?: string;
  archived_reason?: string;
  knowledge?: any;
  service_areas?: any[];
}

interface CompanyState {
  company: Company | null;
  companies: Company[];
  loading: boolean;
  error: string | null;
  lastUpdated: number;
  setCompany: (company: Company | null) => void;
  setCompanies: (companies: Company[]) => void;
  fetchCompanies: () => Promise<void>;
  archiveCompany: (id: string, reason: string) => Promise<void>;
  createCompany: (data: Partial<Company>) => Promise<void>;
  updateCompany: (id: string, data: Partial<Company>) => Promise<void>;
  refreshMetrics: (companyId: string) => Promise<void>;
  updateMetrics: (metrics: CompanyMetrics) => void;
  addCompany: (company: Omit<Company, 'id' | 'created_at'>) => Promise<Company | null>;
  deleteCompany: (id: string) => Promise<void>;
}

export const useCompanyStore = create<CompanyState>((set, get) => ({
  company: null,
  companies: [],
  loading: false,
  error: null,
  lastUpdated: Date.now(),

  setCompany: (company) => {
    set({ company, lastUpdated: Date.now() });
  },

  setCompanies: (companies) => {
    set({ companies });
  },

  fetchCompanies: async () => {
    try {
      set({ loading: true, error: null });
      const { data: companies, error } = await supabase
        .from('companies')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ companies: companies || [], loading: false, lastUpdated: Date.now() });
    } catch (error) {
      console.error('Error fetching companies:', error);
      set({ error: error instanceof Error ? error.message : 'An error occurred', loading: false });
    }
  },

  createCompany: async (data) => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user found');

      // Create company with proper structure
      const { data: company, error: companyError } = await supabase
        .from('companies')
        .insert([{
          ...data,
          owner_id: user.id,
          status: 'active',
          metrics: {
            clientCount: 0,
            messageCount: 0,
            generatorCount: 0,
          },
          settings: {},
        }])
        .select()
        .single();

      if (companyError) throw companyError;

      // Add user as company owner in company_members table
      const { error: memberError } = await supabase
        .from('company_members')
        .insert({
          company_id: company.id,
          user_id: user.id,
          role: 'owner',
        });

      if (memberError) throw memberError;

      // Refresh the companies list
      await get().fetchCompanies();
      
      return company;
    } catch (error) {
      console.error('Company creation error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create company';
      set({ 
        error: errorMessage,
        loading: false 
      });
      throw error;
    }
  },

  updateCompany: async (id, data) => {
    set({ loading: true, error: null });
    try {
      const { error } = await supabase
        .from('companies')
        .update(data)
        .eq('id', id);

      if (error) throw error;

      // Update local state
      const { company, companies } = get();
      if (company?.id === id) {
        set({ company: { ...company, ...data } });
      }
      set({
        companies: companies.map(c => 
          c.id === id ? { ...c, ...data } : c
        )
      });
      
      set({ loading: false, lastUpdated: Date.now() });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update company',
        loading: false 
      });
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
      set({ 
        error: error instanceof Error ? error.message : 'Failed to archive company',
        loading: false 
      });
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
      set({
        error: error instanceof Error ? error.message : 'Failed to add company',
        loading: false
      });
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
      set({
        error: error instanceof Error ? error.message : 'Failed to delete company',
        loading: false
      });
    }
  }
})); 