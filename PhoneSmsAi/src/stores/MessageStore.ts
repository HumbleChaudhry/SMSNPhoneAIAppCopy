import { create } from 'zustand';
import { supabase } from '../../lib/supabase';
import { messageService } from '../services/message.service';
import { useToastStore } from '../components/Toast';
import { Platform, Vibration } from 'react-native';

export interface Message {
  id: string;
  company_id: string;
  client_id: string;
  body: string;
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
  direction: 'inbound' | 'outbound';
  created_at: string;
  metadata?: {
    twilioSid?: string;
    error?: string;
  };
  error?: string;
  retry_count?: number;
}

interface MessageStore {
  messages: any[];
  loading: boolean;
  error: string | null;
  fetchMessages: () => Promise<void>;
  sendMessage: (content: string, recipients: string[]) => Promise<void>;
  subscribeToMessages: () => () => void;
  retryMessage: (messageId: string) => Promise<void>;
  updateMessageStatus: (messageId: string, status: Message['status']) => Promise<void>;
  reassignMessages: (oldClientId: string, newClientId: string) => Promise<void>;
}

export const useMessageStore = create<MessageStore>((set, get) => ({
  messages: [],
  loading: false,
  error: null,

  fetchMessages: async () => {
    set({ loading: true });
    try {
      // First, get all messages
      const { data: messages, error } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Get all unique phone numbers (filter out null values)
      const phoneNumbers = new Set(
        messages
          .map(m => m.from_number)
          .filter(Boolean)
          .map(normalizePhoneNumber)
          .filter(Boolean)
      );

      // For each phone number, get the correct client
      for (const phone of phoneNumbers) {
        const { data: client } = await supabase
          .from('clients')
          .select('id')
          .eq('normalized_phone', phone)
          .single();

        if (client) {
          // Update all messages from this number to use this client_id
          await supabase
            .from('messages')
            .update({ client_id: client.id })
            .eq('from_number', phone);
        }
      }

      // Fetch messages again after consolidation
      const { data: updatedMessages, error: fetchError } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: true });

      if (fetchError) throw fetchError;
      set({ messages: updatedMessages || [], loading: false });
    } catch (error) {
      console.error('Error fetching messages:', error);
      set({ error: error.message, loading: false });
    }
  },

  subscribeToMessages: () => {
    console.log('Setting up message subscription');
    
    const channel = supabase
      .channel('messages')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
        },
        async (payload) => {
          console.log('Received realtime update:', payload);
          
          const currentMessages = get().messages;
          
          switch (payload.eventType) {
            case 'INSERT':
              console.log('New message:', payload.new);
              // Immediately add the message to the state
              set({ messages: [...currentMessages, payload.new] });

              if (payload.new.direction === 'inbound') {
                // Vibrate and show toast
                if (Platform.OS !== 'web') {
                  Vibration.vibrate(200);
                }
                
                useToastStore.getState().showToast(
                  `New message: ${payload.new.body.substring(0, 30)}${payload.new.body.length > 30 ? '...' : ''}`, 
                  'info'
                );

                // Then fetch additional client info if needed
                const { data: client } = await supabase
                  .from('clients')
                  .select('*')
                  .eq('id', payload.new.client_id)
                  .single();

                if (client) {
                  // Update the message with client info
                  set(state => ({
                    messages: state.messages.map(msg =>
                      msg.id === payload.new.id 
                        ? { ...msg, client }
                        : msg
                    )
                  }));
                }
              }
              break;

            case 'UPDATE':
              if (payload.new.status === 'delivered') {
                useToastStore.getState().showToast(
                  'Message delivered', 
                  'success'
                );
              } else if (payload.new.status === 'failed') {
                useToastStore.getState().showToast(
                  `Delivery failed: ${payload.new.error || 'Unknown error'}`, 
                  'error'
                );
              }
              set({
                messages: currentMessages.map(msg =>
                  msg.id === payload.new.id ? payload.new : msg
                )
              });
              break;

            case 'DELETE':
              set({
                messages: currentMessages.filter(msg => msg.id !== payload.old.id)
              });
              break;
          }
        }
      )
      .subscribe();

    return () => {
      console.log('Cleaning up message subscription');
      supabase.removeChannel(channel);
    };
  },

  sendMessage: async (content: string, clientIds: string[]) => {
    try {
      console.log('Sending message:', { content, clientIds });

      const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          body: content,
          client_ids: clientIds,
        }),
      });

      const responseText = await response.text();
      console.log('Response:', response.status, responseText);

      if (!response.ok) {
        throw new Error(`Failed to send message: ${responseText}`);
      }

      const data = JSON.parse(responseText);
      return data;
    } catch (error) {
      console.error('Full error in sendMessage:', error);
      throw error;
    }
  },

  // Add method to retry failed messages
  retryMessage: async (messageId: string) => {
    const message = get().messages.find(m => m.id === messageId);
    if (!message) return;

    // Update status to sending
    set(state => ({
      messages: state.messages.map(msg => 
        msg.id === messageId ? { ...msg, status: 'sending', error: null } : msg
      )
    }));

    try {
      const result = await messageService.sendMessage({
        content: message.body,
        clientIds: [message.client_id],
      });

      // Update message with success status
      set(state => ({
        messages: state.messages.map(msg => 
          msg.id === messageId ? { ...result, status: 'sent' } : msg
        )
      }));
    } catch (error) {
      // Update message with new error
      set(state => ({
        messages: state.messages.map(msg => 
          msg.id === messageId ? { 
            ...msg, 
            status: 'failed', 
            error: error.message,
            retry_count: (msg.retry_count || 0) + 1 
          } : msg
        )
      }));
      throw error;
    }
  },

  // Add method to update message status
  updateMessageStatus: async (messageId: string, status: Message['status']) => {
    set(state => ({
      messages: state.messages.map(msg => 
        msg.id === messageId ? { ...msg, status } : msg
      )
    }));
  },

  // Add function to reassign messages
  reassignMessages: async (oldClientId: string, newClientId: string) => {
    try {
      await supabase
        .from('messages')
        .update({ client_id: newClientId })
        .eq('client_id', oldClientId);
      
      // Update local state
      set((state) => ({
        messages: state.messages.map(msg => 
          msg.client_id === oldClientId 
            ? { ...msg, client_id: newClientId }
            : msg
        )
      }));
    } catch (error) {
      console.error('Error reassigning messages:', error);
    }
  },

  // Add a new function to merge clients and their messages
  mergeClients: async (primaryClientId: string, duplicateClientId: string) => {
    try {
      // Update all messages from duplicate client to primary client
      await supabase
        .from('messages')
        .update({ client_id: primaryClientId })
        .eq('client_id', duplicateClientId);

      // Delete the duplicate client
      await supabase
        .from('clients')
        .delete()
        .eq('id', duplicateClientId);

      // Update local state
      set(state => ({
        messages: state.messages.map(msg => 
          msg.client_id === duplicateClientId 
            ? { ...msg, client_id: primaryClientId }
            : msg
        )
      }));
    } catch (error) {
      console.error('Error merging clients:', error);
      throw error;
    }
  }
}));

// Update the helper function to handle null/undefined
function normalizePhoneNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (phone.startsWith('+')) return phone;
  return `+${digits}`;
} 