import { create } from 'zustand';
import { supabase } from '../../lib/supabase';
import { messageService } from '../services/message.service';

export interface Message {
  id: string;
  company_id: string;
  client_id: string;
  content: string;
  status: 'pending' | 'sent' | 'delivered' | 'failed';
  direction: 'inbound' | 'outbound';
  created_at: string;
  metadata?: {
    twilioSid?: string;
    error?: string;
  };
}

interface MessageStore {
  messages: Message[];
  loading: boolean;
  error: string | null;
  fetchMessages: () => Promise<void>;
  sendMessage: (content: string, clientIds: string[]) => Promise<void>;
}

export const useMessageStore = create<MessageStore>((set, get) => ({
  messages: [],
  loading: false,
  error: null,

  fetchMessages: async () => {
    try {
      set({ loading: true });
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ messages: data || [], loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch messages', loading: false });
    }
  },

  sendMessage: async (content, clientIds) => {
    try {
      set({ loading: true });
      await messageService.sendMessage({ content, clientIds });
      await get().fetchMessages();
      set({ loading: false });
    } catch (error) {
      set({ error: 'Failed to send message', loading: false });
      throw error;
    }
  },
})); 