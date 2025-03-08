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
  fetchMessages: (limit?: number, offset?: number, clientId?: string) => Promise<boolean>;
  sendMessage: (content: string, clientId: string) => Promise<void>;
  subscribeToMessages: () => () => void;
  retryMessage: (messageId: string) => Promise<void>;
  updateMessageStatus: (messageId: string, status: Message['status']) => Promise<void>;
  reassignMessages: (oldClientId: string, newClientId: string) => Promise<void>;
  loadMoreMessages: (clientId: string, limit?: number) => Promise<boolean>;
}

export const useMessageStore = create<MessageStore>((set, get) => ({
  messages: [],
  loading: false,
  error: null,

  fetchMessages: async (limit = 10, offset = 0, clientId?: string) => {
    try {
      set({ loading: true, error: null });
      
      let query = supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      
      // Add client filter if provided
      if (clientId) {
        query = query.eq('client_id', clientId);
      }
      
      // Add offset for pagination
      if (offset > 0) {
        query = query.range(offset, offset + limit - 1);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      
      // If this is the first page (offset=0), replace messages
      // Otherwise append to existing messages
      if (offset === 0) {
        set({ messages: data || [], loading: false });
      } else {
        set(state => ({ 
          messages: [...state.messages, ...(data || [])],
          loading: false 
        }));
      }
      
      // Return whether there are more messages
      return (data || []).length === limit;
    } catch (error) {
      console.error('Error fetching messages:', error);
      set({ error: error.message, loading: false });
      return false;
    }
  },

  subscribeToMessages: () => {
    console.log('Setting up message subscription');
    
    // Create a more specific channel name
    const channel = supabase
      .channel('message-updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT', // Specifically listen for new messages
          schema: 'public',
          table: 'messages',
          filter: `direction=eq.inbound` // Only listen for incoming messages
        },
        async (payload) => {
          console.log('Received new message:', payload);
          
          const currentMessages = get().messages;
          const newMessage = payload.new;

          // Immediately add message to state
          set({ 
            messages: [...currentMessages, newMessage]
          });

          // Show notification
          if (Platform.OS !== 'web') {
            Vibration.vibrate(200);
          }
          
          useToastStore.getState().showToast(
            `New message: ${newMessage.body.substring(0, 30)}${newMessage.body.length > 30 ? '...' : ''}`,
            'info'
          );

          // Fetch associated client info
          const { data: client } = await supabase
            .from('clients')
            .select('*')
            .eq('id', newMessage.client_id)
            .single();

          if (client) {
            // Update message with client info
            set(state => ({
              messages: state.messages.map(msg =>
                msg.id === newMessage.id 
                  ? { ...msg, client }
                  : msg
              )
            }));
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages'
        },
        (payload) => {
          console.log('Message updated:', payload);
          const currentMessages = get().messages;
          
          set({
            messages: currentMessages.map(msg =>
              msg.id === payload.new.id ? payload.new : msg
            )
          });

          if (payload.new.status === 'delivered') {
            useToastStore.getState().showToast(
              'Message delivered',
              'success'
            );
          }
        }
      )
      .subscribe((status) => {
        console.log('Subscription status:', status);
      });

    // Return cleanup function
    return () => {
      console.log('Cleaning up message subscription');
      supabase.removeChannel(channel);
    };
  },

  sendMessage: async (content: string, clientId: string) => {
    try {
      console.log('Sending message:', { content, clientId });
      
      // Create a temporary message ID using our custom function
      const tempId = generateTempId();
      
      // Add optimistic message to state
      set(state => ({
        messages: [
          {
            id: tempId,
            body: content,
            client_id: clientId,
            direction: 'outbound',
            status: 'sending',
            created_at: new Date().toISOString(),
          },
          ...state.messages
        ]
      }));

      // Use the full URL from environment variable
      const apiUrl = `${process.env.EXPO_PUBLIC_API_URL}/api/messages`;
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          body: content,
          client_id: clientId
        })
      });

      if (!response.ok) {
        const responseText = await response.text();
        throw new Error(`Failed to send message: ${responseText}`);
      }

      const data = JSON.parse(await response.text());
      
      // Update the message with the server response
      set(state => ({
        messages: state.messages.map(msg => 
          msg.id === tempId ? { ...data, status: 'sent' } : msg
        )
      }));
      
      // Return the message object (not void)
      return data;
    } catch (error) {
      console.error('Error in sendMessage:', error);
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
        clientIds: message.client_id ? [message.client_id] : [],
      });

      // Update message with success status
      set(state => ({
        messages: state.messages.map(msg => 
          msg.id === messageId ? { ...result, status: 'sent', message_id: result.id } : msg
        )
      }));
    } catch (error) {
      // Update message with new error
      set(state => ({
        messages: state.messages.map(msg => 
          msg.id === messageId ? { 
            ...msg, 
            status: 'failed', 
            error: error instanceof Error ? error.message : 'Unknown error occurred',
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
  },

  // Add a function to load more messages for a specific client
  loadMoreMessages: async (clientId: string, limit = 20) => {
    const { messages } = get();
    const clientMessages = messages.filter(m => m.client_id === clientId);
    
    // If we have no messages yet, just load the first page
    if (clientMessages.length === 0) {
      return await get().fetchMessages(limit, 0, clientId);
    }
    
    // Sort by created_at to find the oldest message
    clientMessages.sort((a, b) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    
    const oldestMessage = clientMessages[0];
    
    // Use a timestamp-based query instead of offset
    try {
      set({ loading: true, error: null });
      
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('client_id', clientId)
        .lt('created_at', oldestMessage.created_at)
        .order('created_at', { ascending: false })
        .limit(limit);
      
      if (error) throw error;
      
      // Add the new messages to the store
      set(state => ({ 
        messages: [...state.messages, ...(data || [])],
        loading: false 
      }));
      
      // Return whether there are more messages
      return (data || []).length === limit;
    } catch (error) {
      console.error('Error loading more messages:', error);
      set({ error: error.message, loading: false });
      return false;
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

function generateTempId() {
  return 'temp-' + Date.now() + '-' + Math.floor(Math.random() * 1000000);
} 