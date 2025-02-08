import { create } from 'zustand';
import { supabase } from '../../lib/supabase';
import { twilioClient } from '../../lib/twilio';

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
      
      // Send to each client
      const promises = clientIds.map(async (clientId) => {
        // Get client phone number
        const { data: client } = await supabase
          .from('clients')
          .select('phone')
          .eq('id', clientId)
          .single();

        if (!client?.phone) throw new Error('Client phone not found');

        // Send via Twilio
        const twilioMessage = await twilioClient.messages.create({
          body: content,
          to: client.phone,
          from: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
        });

        // Store in database
        const { error } = await supabase.from('messages').insert({
          content,
          client_id: clientId,
          status: 'sent',
          direction: 'outbound',
          metadata: { twilioSid: twilioMessage.sid },
        });

        if (error) throw error;
      });

      await Promise.all(promises);
      await get().fetchMessages();
      set({ loading: false });
    } catch (error) {
      set({ error: 'Failed to send message', loading: false });
      throw error;
    }
  },
})); 