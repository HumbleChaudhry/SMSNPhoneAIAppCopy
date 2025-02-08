import { create } from 'zustand';
import { supabase } from '../../lib/supabase';

interface Company {
  id: string;
  name: string;
  status: 'active' | 'archived';
  archived_at?: string;
  archived_reason?: string;
  phone?: string;
  email?: string;
  created_at?: string;
}

interface CompanyState {
  company: Company | null;
  companies: Company[];
  loading: boolean;
  error: string | null;
  setCompany: (company: Company | null) => void;
  fetchCompanies: () => Promise<void>;
  archiveCompany: (id: string, reason: string) => Promise<void>;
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
      if (!user) throw new Error('No user found');

      const { data: companies, error } = await supabase
        .from('companies')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ companies, loading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to fetch companies',
        loading: false 
      });
    }
  },

  archiveCompany: async (id: string, reason: string) => {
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

      // If the archived company was selected, clear it
      const { company } = get();
      if (company?.id === id) {
        set({ company: null });
      }

      // Refresh companies list
      await get().fetchCompanies();
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to archive company',
        loading: false 
      });
    }
  },
})); 