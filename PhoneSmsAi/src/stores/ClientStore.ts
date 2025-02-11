import { create } from 'zustand';
import { supabase } from '../../lib/supabase';

export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  status: string;
  company_id: string;
  chat_theme?: {
    headerBackground: string;
    bubbleOutgoing: string;
    bubbleIncoming: string;
    textOutgoing: string;
    textIncoming: string;
    background: string;
  };
  created_at: string;
  notes?: string;
  last_read_at?: string;
}

interface ClientStore {
  clients: Client[];
  loading: boolean;
  error: string | null;
  fetchClients: () => Promise<void>;
  addClient: (data: Partial<Client>) => Promise<void>;
  updateClient: (id: string, data: Partial<Client>) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  markConversationAsRead: (clientId: string) => Promise<void>;
}

export const useClientStore = create<ClientStore>((set, get) => ({
  clients: [],
  loading: false,
  error: null,

  fetchClients: async () => {
    try {
      set({ loading: true, error: null });
      const { data: clients, error } = await supabase
        .from('clients')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ clients: clients || [], loading: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch clients',
        loading: false,
      });
    }
  },

  addClient: async (data) => {
    try {
      set({ loading: true, error: null });
      const { error } = await supabase.from('clients').insert([data]);
      if (error) throw error;
      await get().fetchClients();
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to add client',
        loading: false,
      });
    }
  },

  updateClient: async (id, data) => {
    try {
      set({ loading: true, error: null });
      const { error } = await supabase
        .from('clients')
        .update(data)
        .eq('id', id);
      if (error) throw error;
      await get().fetchClients();
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to update client',
        loading: false,
      });
    }
  },

  deleteClient: async (id) => {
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

  markConversationAsRead: async (clientId: string) => {
    try {
      const now = new Date().toISOString();
      
      // Update in database
      await supabase
        .from('clients')
        .update({ last_read_at: now })
        .eq('id', clientId);

      // Update local state
      set(state => ({
        clients: state.clients.map(client =>
          client.id === clientId
            ? { ...client, last_read_at: now }
            : client
        )
      }));
    } catch (error) {
      console.error('Error marking conversation as read:', error);
    }
  },
})); 