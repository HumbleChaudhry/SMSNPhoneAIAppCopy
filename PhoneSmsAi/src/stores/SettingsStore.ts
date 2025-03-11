import { create } from 'zustand';
import { supabase } from '../../lib/supabase';

interface CompanySettings {
  business_hours?: any;
  service_areas?: any[];
  knowledge?: any;
  [key: string]: any;
}

interface SettingsState {
  settings: CompanySettings | null;
  loading: boolean;
  error: string | null;
  fetchSettings: (companyId: string) => Promise<void>;
  updateSettings: (companyId: string, updates: Partial<CompanySettings>) => Promise<void>;
  clearSettings: () => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: null,
  loading: false,
  error: null,

  fetchSettings: async (companyId: string) => {
    try {
      set({ loading: true, error: null });
      
      const { data, error } = await supabase
        .from('companies')
        .select('id, business_hours, service_areas, knowledge')
        .eq('id', companyId)
        .single();

      if (error) throw error;
      
      set({ 
        settings: {
          business_hours: data.business_hours,
          service_areas: data.service_areas || [],
          knowledge: data.knowledge || {},
        },
        loading: false 
      });
    } catch (error) {
      console.error('Error fetching settings:', error);
      set({ error: error.message, loading: false });
    }
  },

  updateSettings: async (companyId: string, updates: Partial<CompanySettings>) => {
    try {
      set({ loading: true, error: null });
      
      const { error } = await supabase
        .from('companies')
        .update(updates)
        .eq('id', companyId);

      if (error) throw error;
      
      // Update local state with new settings
      set(state => ({ 
        settings: state.settings ? { ...state.settings, ...updates } : updates,
        loading: false 
      }));
    } catch (error) {
      console.error('Error updating settings:', error);
      set({ error: error.message, loading: false });
    }
  },

  clearSettings: () => {
    set({ settings: null, loading: false, error: null });
  }
})); 