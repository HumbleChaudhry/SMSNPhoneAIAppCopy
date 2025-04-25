import { create } from 'zustand';
import { supabase } from '../../lib/supabase';
import { useEffect } from 'react';
import { useCompanyStore } from './CompanyStore';
import * as Linking from 'expo-linking';

export interface ChatTheme {
  headerBackground?: string;
  bubbleOutgoing?: string;
  bubbleIncoming?: string;
  textOutgoing?: string;
  textIncoming?: string;
  background?: string;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  status: string;
  company_id: string;
  chat_theme?: ChatTheme;
  preferences?: {
    muted?: boolean;
    [key: string]: any;
  };
  created_at: string;
  notes?: string;
  last_read_at?: string;
  unread_count?: number;
  has_unread?: boolean;
  last_message?: string;
}

interface ClientStore {
  clients: Client[];
  loading: boolean;
  error: string | null;
  fetchClients: () => Promise<void>;
  fetchClient: (id: string) => Promise<Client | null>;
  addClient: (client: Omit<Client, 'id' | 'created_at'>) => Promise<void>;
  updateClient: (clientId: string, updates: Partial<Client>) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  mergeClients: (primaryId: string, duplicateId: string) => Promise<void>;
  clearClients: () => void;
  markConversationAsRead: (clientId: string) => Promise<void>;
  directUpdateClient: (clientData: Client) => void;
}

export const useClientStore = create<ClientStore>((set, get) => ({
  clients: [],
  loading: false,
  error: null,

  fetchClients: async () => {
    try {
      set({ loading: true, error: null });
      const companyId = useCompanyStore.getState().company?.id;
      
      if (!companyId) {
        try {
          // Check current route without using window.location
          const url = Linking.parseInitialURLAsync 
            ? await Linking.parseInitialURLAsync() 
            : { path: '' };
          
          const currentPath = url.path || '';
          
          // If we're in onboarding, login, or signup screens, don't show an error
          if (currentPath.includes('onboarding') || 
              currentPath.includes('login') || 
              currentPath.includes('sign')) {
            console.log('No company selected, but we appear to be in auth flow - skipping client fetch');
            set({ loading: false });
            return;
          }
        } catch (e) {
          console.log('Error checking route:', e);
        }
        
        console.error('No company selected');
        set({ error: 'Please select a company first', loading: false });
        return;
      }

      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .eq('company_id', companyId);

      if (error) throw error;

      set({ clients: data || [], loading: false });
    } catch (error) {
      console.error('Error fetching clients:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to fetch clients',
        loading: false 
      });
    }
  },

  fetchClient: async (id: string) => {
    try {
      const { data: client, error } = await supabase
        .from('clients')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return client;
    } catch (error) {
      console.error('Error fetching client:', error);
      return null;
    }
  },

  addClient: async (client: Omit<Client, 'id' | 'created_at'>) => {
    try {
      set({ loading: true, error: null });
      const { error } = await supabase.from('clients').insert([client]);
      if (error) throw error;
      await get().fetchClients();
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to add client',
        loading: false,
      });
    }
  },

  updateClient: async (clientId: string, updates: Partial<Client>) => {
    try {
      set({ loading: true, error: null });
      const { error } = await supabase
        .from('clients')
        .update(updates)
        .eq('id', clientId);

      if (error) throw error;
      await get().fetchClients();
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to update client',
        loading: false,
      });
    }
  },

  // Add direct update client method (for MessageStore)
  directUpdateClient: (clientData: Client) => {
    try {
      // Update in local state first
      set(state => ({
        clients: state.clients.map(c => 
          c.id === clientData.id ? clientData : c
        )
      }));
      
      // Then update in database asynchronously
      supabase
        .from('clients')
        .update(clientData)
        .eq('id', clientData.id)
        .then(({ error }) => {
          if (error) {
            console.error('Error updating client in database:', error);
            // Refresh to ensure state is consistent
            get().fetchClients();
          }
        });
    } catch (error) {
      console.error('Error in direct client update:', error);
      // Refresh to ensure state is consistent
      get().fetchClients();
    }
  },

  deleteClient: async (id: string) => {
    try {
      set({ loading: true, error: null });
      const { error } = await supabase.from('clients').delete().eq('id', id);
      if (error) throw error;
      await get().fetchClients();
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to delete client',
        loading: false,
      });
    }
  },

  mergeClients: async (primaryId: string, duplicateId: string) => {
    try {
      set({ loading: true, error: null });
      const { error } = await supabase
        .from('clients')
        .update({ company_id: primaryId })
        .eq('company_id', duplicateId);

      if (error) throw error;
      await get().fetchClients();
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to merge clients',
        loading: false,
      });
    }
  },

  clearClients: () => {
    set({ clients: [], loading: false, error: null });
    console.log('Clients cleared');
  },

  markConversationAsRead: async (clientId: string) => {
    try {
      // First check if this client actually has unread messages
      const client = get().clients.find(c => c.id === clientId);
      if (!client || (client.unread_count === 0 && !client.has_unread)) {
        return; // Don't do anything if already marked as read
      }
      
      set(state => {
        const updatedClients = state.clients.map(c => {
          if (c.id === clientId) {
            return { ...c, unread_count: 0, has_unread: false };
          }
          return c;
        });
        return { clients: updatedClients };
      });
      
      await supabase
        .from('clients')
        .update({ 
          unread_count: 0,
          has_unread: false,
          last_read_at: new Date().toISOString()
        })
        .eq('id', clientId);
      
      console.log('Marked conversation as read:', clientId);
    } catch (error) {
      console.error('Error marking conversation as read:', error);
    }
  },
}));

// Hook to initialize the client store
export function useInitializeClientStore() {
  const fetchClients = useClientStore(state => state.fetchClients);
  
  useEffect(() => {
    fetchClients();
  }, [fetchClients]);
} 