import { create } from 'zustand';
import { supabase } from '../../lib/supabase';
import { useEffect } from 'react';
import { ChatTheme } from './types';

export interface Client {
  id: string;
  name: string | null;
  phone: string;
  email: string | null;
  company_id: string;
  created_at: string;
  updated_at: string;
  unread_count: number;
  last_message_at: string | null;
  notes: string | null;
  tags: string[] | null;
  chat_theme?: ChatTheme;
  preferences?: {
    muted?: boolean;
    notifications?: boolean;
    [key: string]: any;
  };
  allow_ai_scheduling?: boolean;
  scheduling_preferences?: {
    preferred_days?: number[]; // 0-6 for days of week
    preferred_times?: string[]; // e.g. ["morning", "afternoon"]
    meeting_type_id?: string;
    preferred_duration?: number;
    preferred_location?: string;
    notes?: string;
    [key: string]: any;
  };
}

interface ClientStore {
  clients: Client[];
  loading: boolean;
  error: Error | null;
  fetchClients: () => Promise<void>;
  addClient: (client: Partial<Client>) => Promise<Client>;
  updateClient: (id: string, updates: Partial<Client>) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  getClientByPhone: (phone: string) => Client | undefined;
  getClientById: (id: string) => Client | undefined;
  markConversationAsRead: (clientId: string) => Promise<void>;
  clearClients: () => void;
}

export const useClientStore = create<ClientStore>((set, get) => ({
  clients: [],
  loading: false,
  error: null,
  
  fetchClients: async () => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('clients')
        .select('*');
        
      if (error) throw error;
      
      set({ clients: data || [], loading: false });
    } catch (error: any) {
      console.error('Error fetching clients:', error);
      set({ error, loading: false });
    }
  },
  
  addClient: async (client) => {
    set({ loading: true, error: null });
    try {
      // Check if client with this phone already exists
      const existingClient = get().getClientByPhone(client.phone!);
      if (existingClient) {
        return existingClient;
      }
      
      const { data, error } = await supabase
        .from('clients')
        .insert(client)
        .select('*')
        .single();
        
      if (error) throw error;
      
      set(state => ({
        clients: [...state.clients, data],
        loading: false
      }));
      
      return data;
    } catch (error: any) {
      console.error('Error adding client:', error);
      set({ error, loading: false });
      throw error;
    }
  },
  
  updateClient: async (id, updates) => {
    set({ loading: true, error: null });
    try {
      const { error } = await supabase
        .from('clients')
        .update(updates)
        .eq('id', id);
        
      if (error) throw error;
      
      set(state => ({
        clients: state.clients.map(client => 
          client.id === id ? { ...client, ...updates } : client
        ),
        loading: false
      }));
    } catch (error: any) {
      console.error('Error updating client:', error);
      set({ error, loading: false });
      throw error;
    }
  },
  
  deleteClient: async (id) => {
    set({ loading: true, error: null });
    try {
      const { error } = await supabase
        .from('clients')
        .delete()
        .eq('id', id);
        
      if (error) throw error;
      
      set(state => ({
        clients: state.clients.filter(client => client.id !== id),
        loading: false
      }));
    } catch (error: any) {
      console.error('Error deleting client:', error);
      set({ error, loading: false });
      throw error;
    }
  },
  
  getClientByPhone: (phone) => {
    return get().clients.find(client => client.phone === phone);
  },
  
  getClientById: (id) => {
    return get().clients.find(client => client.id === id);
  },
  
  markConversationAsRead: async (clientId) => {
    try {
      // Update local state immediately for better UX
      set(state => ({
        clients: state.clients.map(client => 
          client.id === clientId ? { ...client, unread_count: 0 } : client
        )
      }));
      
      // Send update to server
      const { error } = await supabase
        .from('clients')
        .update({ unread_count: 0 })
        .eq('id', clientId);
        
      if (error) throw error;
    } catch (error: any) {
      console.error('Error marking conversation as read:', error);
      // Revert the change if the API call failed
      await get().fetchClients();
    }
  },
  
  clearClients: () => {
    set({ clients: [], loading: false, error: null });
  }
}));

// Hook to initialize the client store
export function useInitializeClientStore() {
  const fetchClients = useClientStore(state => state.fetchClients);
  
  useEffect(() => {
    fetchClients();
  }, [fetchClients]);
} 