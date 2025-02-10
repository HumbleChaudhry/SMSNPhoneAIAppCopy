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
  messages: any[];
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
    set({ loading: true, error: null });
    try {
      const { data: messages, error } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ messages: messages || [] });
    } catch (error) {
      console.error('Error fetching messages:', error);
      set({ error: error.message });
    } finally {
      set({ loading: false });
    }
  },

  sendMessage: async (content: string, clientIds: string[]) => {
    set({ loading: true, error: null });
    try {
      const result = await messageService.sendMessage({
        content,
        clientIds,
      });

      // Refresh messages after sending
      await get().fetchMessages();

      return result;
    } catch (error) {
      console.error('Error sending message:', error);
      set({ error: error.message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },
})); 