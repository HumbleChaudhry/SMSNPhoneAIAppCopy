import { create } from 'zustand';
import { supabase } from '../../lib/supabase';

interface Company {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  created_at?: string;
}

interface CompanyState {
  company: Company | null;
  loading: boolean;
  error: string | null;
  setCompany: (company: Company | null) => void;
  fetchCompany: () => Promise<void>;
}

export const useCompanyStore = create<CompanyState>((set) => ({
  company: null,
  loading: false,
  error: null,
  setCompany: (company) => set({ company }),
  fetchCompany: async () => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user found');

      const { data: company, error } = await supabase
        .from('companies')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      set({ company, loading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to fetch company',
        loading: false 
      });
    }
  },
})); 