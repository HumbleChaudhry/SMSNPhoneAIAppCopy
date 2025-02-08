import { create } from 'zustand';
import { supabase } from '../../lib/supabase';

interface CompanyMetrics {
  clientCount: number;
  messageCount: number;
  generatorCount: number;
  // Add more metrics as needed
}

interface Company {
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
}

interface CompanyState {
  company: Company | null;
  companies: Company[];
  loading: boolean;
  error: string | null;
  setCompany: (company: Company | null) => void;
  fetchCompanies: () => Promise<void>;
  archiveCompany: (id: string, reason: string) => Promise<void>;
  createCompany: (data: Partial<Company>) => Promise<void>;
  updateCompany: (id: string, data: Partial<Company>) => Promise<void>;
  refreshMetrics: (companyId: string) => Promise<void>;
}

export const useCompanyStore = create<CompanyState>((set, get) => ({
  company: null,
  companies: [],
  loading: false,
  error: null,

  setCompany: (company) => set({ company }),

  fetchCompanies: async () => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      console.log('Current user:', user); // Debug log
      
      if (!user) throw new Error('No user found');

      // First, log memberships query
      const { data: memberships, error: membershipError } = await supabase
        .from('company_members')
        .select('company_id')
        .eq('user_id', user.id);

      console.log('Memberships:', memberships, 'Error:', membershipError); // Debug log

      if (membershipError) throw membershipError;

      const companyIds = memberships.map(m => m.company_id);
      console.log('Company IDs:', companyIds); // Debug log

      // Then log companies query
      const { data: companies, error } = await supabase
        .from('companies')
        .select('*, metrics:companies_metrics(*)')
        .in('id', companyIds)
        .order('created_at', { ascending: false });

      console.log('Companies:', companies, 'Error:', error); // Debug log

      if (error) throw error;
      set({ companies, loading: false });
    } catch (error) {
      console.error('Detailed fetch error:', error); // Detailed error log
      set({ 
        error: error instanceof Error ? error.message : 'Failed to fetch companies',
        loading: false 
      });
    }
  },

  createCompany: async (data) => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user found');

      // Create company
      const { data: company, error: companyError } = await supabase
        .from('companies')
        .insert({
          ...data,
          user_id: user.id,
          status: 'active',
          metrics: {
            clientCount: 0,
            messageCount: 0,
            generatorCount: 0,
          },
        })
        .select()
        .single();

      if (companyError) throw companyError;

      // Add user as company owner
      const { error: memberError } = await supabase
        .from('company_members')
        .insert({
          company_id: company.id,
          user_id: user.id,
          role: 'owner',
        });

      if (memberError) throw memberError;

      await get().fetchCompanies();
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to create company',
        loading: false 
      });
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
      await get().fetchCompanies();
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update company',
        loading: false 
      });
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
})); 