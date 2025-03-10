import { create } from 'zustand';
import { supabase } from '../../lib/supabase';
import { useCompanyStore } from './CompanyStore';

export interface BusinessHours {
  monday: { open: string; close: string; isOpen: boolean };
  tuesday: { open: string; close: string; isOpen: boolean };
  wednesday: { open: string; close: string; isOpen: boolean };
  thursday: { open: string; close: string; isOpen: boolean };
  friday: { open: string; close: string; isOpen: boolean };
  saturday: { open: string; close: string; isOpen: boolean };
  sunday: { open: string; close: string; isOpen: boolean };
}

export interface ServiceArea {
  id: string;
  name: string;
  zipcode: string;
  is_active: boolean;
}

export interface AIKnowledge {
  services: string[];
  specialties: string[];
  pricing: Record<string, string>;
  policies: string[];
  faq: { question: string; answer: string }[];
}

export interface CompanySettings {
  id: string;
  company_id: string;
  business_hours: BusinessHours;
  service_areas: ServiceArea[];
  ai_knowledge: AIKnowledge;
  notification_preferences: {
    email_notifications: boolean;
    sms_notifications: boolean;
    app_notifications: boolean;
  };
  updated_at: string;
}

interface SettingsStore {
  settings: CompanySettings | null;
  loading: boolean;
  error: string | null;
  
  // Fetch settings for the current company
  fetchSettings: () => Promise<CompanySettings | null>;
  
  // Update business hours
  updateBusinessHours: (hours: BusinessHours) => Promise<void>;
  
  // Update service areas
  addServiceArea: (area: Omit<ServiceArea, 'id'>) => Promise<void>;
  updateServiceArea: (id: string, updates: Partial<ServiceArea>) => Promise<void>;
  deleteServiceArea: (id: string) => Promise<void>;
  
  // Update AI knowledge
  updateAIKnowledge: (knowledge: AIKnowledge) => Promise<void>;
  
  // Update notification preferences
  updateNotificationPreferences: (preferences: CompanySettings['notification_preferences']) => Promise<void>;
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: null,
  loading: false,
  error: null,
  
  fetchSettings: async () => {
    const currentCompany = useCompanyStore.getState().currentCompany;
    if (!currentCompany) {
      set({ error: 'No company selected' });
      return null;
    }
    
    try {
      set({ loading: true, error: null });
      
      // First check if settings exist
      const { data: existingSettings, error: fetchError } = await supabase
        .from('company_settings')
        .select('*')
        .eq('company_id', currentCompany.id)
        .single();
      
      if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 is "no rows returned"
        throw fetchError;
      }
      
      // If settings exist, return them
      if (existingSettings) {
        set({ settings: existingSettings, loading: false });
        return existingSettings;
      }
      
      // Otherwise create default settings
      const defaultSettings = {
        company_id: currentCompany.id,
        business_hours: {
          monday: { open: '09:00', close: '17:00', isOpen: true },
          tuesday: { open: '09:00', close: '17:00', isOpen: true },
          wednesday: { open: '09:00', close: '17:00', isOpen: true },
          thursday: { open: '09:00', close: '17:00', isOpen: true },
          friday: { open: '09:00', close: '17:00', isOpen: true },
          saturday: { open: '10:00', close: '15:00', isOpen: false },
          sunday: { open: '10:00', close: '15:00', isOpen: false },
        },
        service_areas: [],
        ai_knowledge: {
          services: [],
          specialties: [],
          pricing: {},
          policies: [],
          faq: []
        },
        notification_preferences: {
          email_notifications: true,
          sms_notifications: true,
          app_notifications: true,
        }
      };
      
      const { data: newSettings, error: insertError } = await supabase
        .from('company_settings')
        .insert(defaultSettings)
        .select()
        .single();
      
      if (insertError) throw insertError;
      
      set({ settings: newSettings, loading: false });
      return newSettings;
      
    } catch (error) {
      console.error('Error fetching company settings:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to load settings', 
        loading: false 
      });
      return null;
    }
  },
  
  updateBusinessHours: async (hours) => {
    const { settings } = get();
    if (!settings) throw new Error('Settings not loaded');
    
    try {
      set({ loading: true, error: null });
      
      const { error } = await supabase
        .from('company_settings')
        .update({ business_hours: hours })
        .eq('id', settings.id);
      
      if (error) throw error;
      
      // Update local state
      set({ 
        settings: { ...settings, business_hours: hours },
        loading: false 
      });
    } catch (error) {
      console.error('Error updating business hours:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update business hours', 
        loading: false 
      });
      throw error;
    }
  },
  
  addServiceArea: async (area) => {
    const { settings } = get();
    if (!settings) throw new Error('Settings not loaded');
    
    try {
      set({ loading: true, error: null });
      
      const newArea = {
        ...area,
        id: crypto.randomUUID()
      };
      
      const updatedAreas = [...settings.service_areas, newArea];
      
      const { error } = await supabase
        .from('company_settings')
        .update({ service_areas: updatedAreas })
        .eq('id', settings.id);
      
      if (error) throw error;
      
      // Update local state
      set({ 
        settings: { ...settings, service_areas: updatedAreas },
        loading: false 
      });
    } catch (error) {
      console.error('Error adding service area:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to add service area', 
        loading: false 
      });
      throw error;
    }
  },
  
  updateServiceArea: async (id, updates) => {
    const { settings } = get();
    if (!settings) throw new Error('Settings not loaded');
    
    try {
      set({ loading: true, error: null });
      
      const updatedAreas = settings.service_areas.map(area => 
        area.id === id ? { ...area, ...updates } : area
      );
      
      const { error } = await supabase
        .from('company_settings')
        .update({ service_areas: updatedAreas })
        .eq('id', settings.id);
      
      if (error) throw error;
      
      // Update local state
      set({ 
        settings: { ...settings, service_areas: updatedAreas },
        loading: false 
      });
    } catch (error) {
      console.error('Error updating service area:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update service area', 
        loading: false 
      });
      throw error;
    }
  },
  
  deleteServiceArea: async (id) => {
    const { settings } = get();
    if (!settings) throw new Error('Settings not loaded');
    
    try {
      set({ loading: true, error: null });
      
      const updatedAreas = settings.service_areas.filter(area => area.id !== id);
      
      const { error } = await supabase
        .from('company_settings')
        .update({ service_areas: updatedAreas })
        .eq('id', settings.id);
      
      if (error) throw error;
      
      // Update local state
      set({ 
        settings: { ...settings, service_areas: updatedAreas },
        loading: false 
      });
    } catch (error) {
      console.error('Error deleting service area:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to delete service area', 
        loading: false 
      });
      throw error;
    }
  },
  
  updateAIKnowledge: async (knowledge) => {
    const { settings } = get();
    if (!settings) throw new Error('Settings not loaded');
    
    try {
      set({ loading: true, error: null });
      
      const { error } = await supabase
        .from('company_settings')
        .update({ ai_knowledge: knowledge })
        .eq('id', settings.id);
      
      if (error) throw error;
      
      // Update local state
      set({ 
        settings: { ...settings, ai_knowledge: knowledge },
        loading: false 
      });
    } catch (error) {
      console.error('Error updating AI knowledge:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update AI knowledge', 
        loading: false 
      });
      throw error;
    }
  },
  
  updateNotificationPreferences: async (preferences) => {
    const { settings } = get();
    if (!settings) throw new Error('Settings not loaded');
    
    try {
      set({ loading: true, error: null });
      
      const { error } = await supabase
        .from('company_settings')
        .update({ notification_preferences: preferences })
        .eq('id', settings.id);
      
      if (error) throw error;
      
      // Update local state
      set({ 
        settings: { ...settings, notification_preferences: preferences },
        loading: false 
      });
    } catch (error) {
      console.error('Error updating notification preferences:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update notification preferences', 
        loading: false 
      });
      throw error;
    }
  },
})); 