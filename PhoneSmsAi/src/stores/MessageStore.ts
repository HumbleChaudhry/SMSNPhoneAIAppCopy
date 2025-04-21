import { create } from 'zustand';
import { supabase } from '../../lib/supabase';
import { messageService } from '../services/message.service';
import { useToastStore } from '../components/Toast';
import { Platform, Vibration } from 'react-native';
import { useClientStore } from './ClientStore';
import { useCompanyStore } from './CompanyStore';
import { PostgrestError } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';

export interface Message {
  id: string;
  client_id: string | null;
  body: string;
  direction: 'inbound' | 'outbound';
  created_at: string;
  from_number?: string;
  to_number?: string;
  read_at?: string;
  metadata?: {
    from?: string;
    to?: string;
  };
  company_id: string;
  status?: 'pending' | 'sent' | 'delivered' | 'failed' | 'sending';
  error?: string | null;
  retry_count?: number;
}

interface MessageState {
  messages: Message[];
  loading: boolean;
  error: string | null;
}

interface MessageActions {
  fetchMessages: (limit?: number, offset?: number, clientId?: string) => Promise<boolean>;
  sendMessage: (content: string, clientId: string) => Promise<void>;
  subscribeToMessages: () => () => void;
  retryMessage: (messageId: string) => Promise<void>;
  updateMessageStatus: (messageId: string, status: Message['status']) => Promise<void>;
  reassignMessages: (oldClientId: string, newClientId: string) => Promise<void>;
  loadMoreMessages: (clientId: string, limit?: number) => Promise<boolean>;
  clearMessages: () => void;
}

type MessageStore = MessageState & MessageActions;

export const useMessageStore = create<MessageStore>((set, get) => ({
  messages: [],
  loading: false,
  error: null,

  clearMessages: () => {
    set({ messages: [], loading: false, error: null });
    console.log('Messages cleared');
  },

  fetchMessages: async (limit = 9999, offset = 0, clientId?: string) => {
    try {
      set({ loading: true, error: null });
      
      // Get current company ID from CompanyStore
      const companyId = useCompanyStore.getState().company?.id;
      if (!companyId) {
        // Check current route without using window.location
        const url = Linking.parseInitialURLAsync 
          ? await Linking.parseInitialURLAsync() 
          : { path: '' };
        
        const currentPath = url.path || '';
        
        // If we're in onboarding, login, or signup screens, don't show an error
        if (currentPath.includes('onboarding') || 
            currentPath.includes('login') || 
            currentPath.includes('sign')) {
          console.log('No company selected, but we appear to be in auth flow - skipping message fetch');
          set({ loading: false });
          return false;
        }
        
        console.error('No company selected');
        set({ loading: false, error: 'No company selected' });
        return false;
      }
      
      console.log('===== FETCHING MESSAGES =====');
      console.log(`Company ID: ${companyId}`);
      console.log(`Limit: ${limit} (ESSENTIALLY UNLIMITED)`, `Offset: ${offset}`);
      console.log(`Client ID filter: ${clientId || 'none'}`);
      
      // EXTRA CHECK: Directly check for null client_id messages first for debugging
      console.log('SPECIAL DEBUG: Checking for null client_id messages directly...');
      const { data: nullClientData, error: nullClientError } = await supabase
        .from('messages')
        .select('*')
        .eq('company_id', companyId)
        .is('client_id', null);
        
      if (nullClientError) {
        console.error('Error checking for null client_id messages:', nullClientError);
      } else {
        console.log(`DIRECT CHECK FOUND ${nullClientData?.length || 0} messages with null client_id`);
        
        if (nullClientData && nullClientData.length > 0) {
          console.log('FOUND NULL CLIENT_ID MESSAGES IN DATABASE!');
          nullClientData.forEach((msg, i) => {
            console.log(`DB null client msg ${i+1}:`, {
              id: msg.id,
              from: msg.from_number,
              to: msg.to_number,
              company_id: msg.company_id,
              body: msg.body?.substring(0, 20),
              direction: msg.direction,
              created_at: msg.created_at
            });
          });
        }
      }
      
      // Regular message query
      let query = supabase
        .from('messages')
        .select('*')
        .eq('company_id', companyId) // Filter by company ID
        .order('created_at', { ascending: false });
      
      // IMPORTANT: No limit - fetch ALL messages!
      console.log('FETCHING ALL MESSAGES WITHOUT LIMIT!');
      
      if (clientId) {
        // If clientId is provided, only fetch messages for that client
        query = query.eq('client_id', clientId);
      } else {
        // IMPORTANT: We must fetch both null client_id and non-null client_id messages
        // instead of filtering by client_id, to ensure we see unsaved number conversations
        console.log('Fetching ALL messages including those with null client_id');
      }
      
      if (offset > 0) {
        query = query.range(offset, offset + limit - 1);
      }
      
      console.log('Executing query...');
      const { data, error } = await query;
      
      if (error) throw error;
      
      console.log(`Got ${data?.length || 0} messages`);
      // Count messages with null client_id
      const nullClientMessages = data?.filter(msg => msg.client_id === null) || [];
      console.log(`Messages with null client_id: ${nullClientMessages.length}`);
      
      // Show phone numbers for messages with null client_id
      if (nullClientMessages.length > 0) {
        console.log('FOUND MESSAGES WITH NULL CLIENT_ID!');
        nullClientMessages.forEach((msg, i) => {
          console.log(`Null client msg ${i+1}:`, {
            from: msg.from_number,
            to: msg.to_number,
            company_id: msg.company_id,
            body: msg.body?.substring(0, 20),
            direction: msg.direction,
            created_at: msg.created_at
          });
        });
      }
      
      // Cast data as Message[] to avoid type errors
      const typedData = data as Message[];
      
      set(state => ({ 
        messages: offset === 0 ? typedData : [...state.messages, ...typedData],
        loading: false 
      }));
      console.log('===== END FETCHING MESSAGES =====');
      
      return true;
    } catch (error: any) {
      console.error('Error fetching messages:', error);
      set({ loading: false, error: error.message });
      return false;
    }
  },

  subscribeToMessages: () => {
    console.log('Setting up message subscription');
    
    // Log the current state to ensure store is working
    console.log('Current message count:', get().messages.length);
    
    const channel = supabase
      .channel('message-updates')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen for all events (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'messages'
        },
        async (payload) => {
          console.log('Received real-time message update:', payload);
          
          // We'll handle three types of events
          if (payload.eventType === 'INSERT') {
            console.log('New message received:', payload.new);
            
            // Add inbound message to store
            set(state => ({
              messages: [payload.new, ...state.messages]
            }));
            
            // Only show notification and vibrate for inbound messages
            if (payload.new.direction === 'inbound') {
              console.log('Processing inbound message notification');
              
              // Vibrate device - DISABLED
              /* 
              if (Platform.OS !== 'web') {
                try {
                  Vibration.vibrate([0, 200, 100, 200]);
                  console.log('Device vibration triggered');
                } catch (err) {
                  console.error('Vibration error:', err);
                }
              }
              */
              
              // Toast notification - DISABLED
              /*
              try {
                useToastStore.getState().showToast(
                  `New message: ${payload.new.body.substring(0, 30)}${payload.new.body.length > 30 ? '...' : ''}`,
                  'info'
                );
                console.log('Toast notification shown');
              } catch (err) {
                console.error('Toast error:', err);
              }
              */
              
              // Just log instead of showing toast or vibrating
              console.log('New message received - toast notifications disabled');
              
              // Update client with unread status
              try {
                const clientStore = useClientStore.getState();
                console.log('ClientStore accessed:', clientStore.clients.length);
                
                const client = clientStore.clients.find(c => c.id === payload.new.client_id);
                console.log('Client found:', client?.id, client?.name);
                
                if (client) {
                  console.log('Updating client with unread message');
                  clientStore.updateClient({
                    ...client,
                    last_message: payload.new.body,
                    unread_count: (client.unread_count || 0) + 1,
                    has_unread: true
                  });
                  console.log('Client updated with unread status');
                }
              } catch (err) {
                console.error('Client update error:', err);
              }
            }
          }
        }
      )
      .subscribe((status) => {
        console.log('Subscription status:', status);
      });
    
    return () => {
      console.log('Cleaning up message subscription');
      channel.unsubscribe();
    };
  },

  sendMessage: async (content: string, clientId: string) => {
    // Keep tempId outside try/catch
    const tempId = generateTempId();
    
    try {
      console.log('Sending message:', { content, clientId });
      
      // Get company ID
      const companyId = useCompanyStore.getState().company?.id;
      if (!companyId) throw new Error('No company selected');
      
      // Determine if this is a phone number
      const isPhoneNumber = clientId.startsWith('+');
      const company = useCompanyStore.getState().company;
      const fromNumber = company?.twilio_phone_number;
      
      // Get client phone number if this is a client ID
      let clientPhone;
      if (!isPhoneNumber) {
        const clientsState = useClientStore.getState();
        const client = clientsState.clients.find(c => c.id === clientId);
        clientPhone = client?.phone;
      }
      
      // Create optimistic message
      const optimisticMessage = {
        id: tempId,
        body: content,
        client_id: isPhoneNumber ? null : clientId,
        direction: 'outbound',
        status: 'sending',
        created_at: new Date().toISOString(),
        company_id: companyId,
        from_number: fromNumber,
        to_number: isPhoneNumber ? clientId : clientPhone
      };
      
      // Add to state
      set(state => ({ messages: [optimisticMessage, ...state.messages] }));

      let responseData;
      
      if (isPhoneNumber) {
        // For unknown numbers, we need to handle both message and activity creation
        
        // 1. First send message via API
        const apiUrl = `${process.env.EXPO_PUBLIC_API_URL}/api/webhook/send-sms`;
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            body: content,
            to: clientId,
            from: fromNumber,
            companyId: companyId,
            apiKey: process.env.EXPO_PUBLIC_SMS_API_KEY || 'default-key'
          })
        });
        
        if (!response.ok) {
          throw new Error(`API failed: ${await response.text()}`);
        }
        
        // 2. Insert message directly
        const { data: msgData, error: msgError } = await supabase
          .from('messages')
          .insert({
            body: content,
            company_id: companyId,
            client_id: null, // null for unknown numbers
            from_number: fromNumber,
            to_number: clientId,
            direction: 'outbound',
            status: 'delivered'
          })
          .select()
          .single();
        
        if (msgError) throw new Error(`Failed to save message: ${msgError.message}`);
        
        // 3. Insert activity manually - based on the schema from the screenshot
        // Only include columns that actually exist in the table
        const { error: actError } = await supabase
          .from('activities')
          .insert({
            company_id: companyId,
            activity_type: 'message',
            title: `Message sent to ${clientId}`,
            description: content.substring(0, 100),
            reference_id: msgData.id,
            reference_type: 'message'
          });
        
        if (actError) {
          console.error('Failed to create activity:', actError);
          // Continue even if activity creation fails
        }
        
        responseData = msgData;
      } else {
        // For regular clients, use the standard API which triggers normal activity creation
        const apiUrl = `${process.env.EXPO_PUBLIC_API_URL}/api/messages`;
        
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            body: content,
            client_id: clientId,
            company_id: companyId
          })
        });

        if (!response.ok) {
          throw new Error(`Failed to send message: ${await response.text()}`);
        }

        const responseText = await response.text();
        try {
          responseData = JSON.parse(responseText);
        } catch (e) {
          console.error('Error parsing response:', responseText);
          throw new Error('Invalid response format');
        }
      }
      
      // Update UI with response
      set(state => ({
        messages: state.messages.map(msg => 
          msg.id === tempId ? { ...responseData, status: 'delivered' } : msg
        )
      }));
      
      return responseData;
    } catch (error) {
      console.error('Error in sendMessage:', error);
      
      // Update failed message status
      set(state => ({
        messages: state.messages.map(msg => 
          msg.id === tempId ? { ...msg, status: 'failed', error: error.message } : msg
        )
      }));
      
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
  loadMoreMessages: async (clientId: string, limit = 10) => {
    const store = get();
    const { messages } = store;
    const companyId = useCompanyStore.getState().company?.id;
    if (!companyId) return false;

    // Handle phone numbers
    if (clientId.startsWith('+')) {
      // Filter messages for this phone number
      const clientMessages = messages.filter((msg: Message) => {
        const fromNumber = String(msg.from_number || msg.metadata?.from || '');
        const toNumber = String(msg.to_number || msg.metadata?.to || '');
        return (msg.direction === 'inbound' && fromNumber === clientId) || 
               (msg.direction === 'outbound' && toNumber === clientId);
      });

      // If we have no messages yet, just load the first page
      if (clientMessages.length === 0) {
        try {
          const { data, error } = await supabase
            .from('messages')
            .select('*')
            .eq('company_id', companyId)
            .or(`from_number.eq.${clientId},to_number.eq.${clientId}`)
            .order('created_at', { ascending: false })
            .limit(limit);

          if (error) throw error as PostgrestError;

          if (data) {
            // Deduplicate and sort messages
            const messageMap = new Map<string, Message>();
            [...messages, ...data].forEach(msg => {
              if (!messageMap.has(msg.id)) {
                messageMap.set(msg.id, msg as Message);
              }
            });
            const sortedMessages = Array.from(messageMap.values()).sort((a, b) => 
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            );
            set(state => ({ ...state, messages: sortedMessages }));
          }

          return (data || []).length === limit;
        } catch (error: unknown) {
          console.error('Error loading initial messages for phone number:', error);
          return false;
        }
      }

      // Sort by created_at to find the oldest message
      clientMessages.sort((a, b) => 
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );

      const oldestMessage = clientMessages[0];

      try {
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .eq('company_id', companyId)
          .or(`from_number.eq.${clientId},to_number.eq.${clientId}`)
          .lt('created_at', oldestMessage.created_at)
          .order('created_at', { ascending: false })
          .limit(limit);

        if (error) throw error as PostgrestError;

        if (data) {
          // Deduplicate and sort messages
          const messageMap = new Map<string, Message>();
          [...messages, ...data].forEach(msg => {
            if (!messageMap.has(msg.id)) {
              messageMap.set(msg.id, msg as Message);
            }
          });
          const sortedMessages = Array.from(messageMap.values()).sort((a, b) => 
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
          set(state => ({ ...state, messages: sortedMessages }));
        }

        return (data || []).length === limit;
      } catch (error: unknown) {
        console.error('Error loading more messages for phone number:', error);
        return false;
      }
    }

    // Handle saved clients (existing logic)
    const clientMessages = messages.filter((msg: Message) => msg.client_id === clientId);
    
    if (clientMessages.length === 0) {
      return await store.fetchMessages(limit, 0, clientId);
    }
    
    clientMessages.sort((a, b) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    
    const oldestMessage = clientMessages[0];
    
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('client_id', clientId)
        .eq('company_id', companyId)
        .lt('created_at', oldestMessage.created_at)
        .order('created_at', { ascending: false })
        .limit(limit);
      
      if (error) throw error as PostgrestError;
      
      if (data) {
        // Deduplicate and sort messages
        const messageMap = new Map<string, Message>();
        [...messages, ...data].forEach(msg => {
          if (!messageMap.has(msg.id)) {
            messageMap.set(msg.id, msg as Message);
          }
        });
        const sortedMessages = Array.from(messageMap.values()).sort((a, b) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        set(state => ({ ...state, messages: sortedMessages }));
      }
      
      return (data || []).length === limit;
    } catch (error: unknown) {
      console.error('Error loading more messages:', error);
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

// Add a method to check if messages are already loaded for a client
function areMessagesLoadedForClient(clientId: string): boolean {
  // Check if we have at least some messages for this client
  const state = useMessageStore.getState();
  return state.messages.some((msg: Message) => msg.client_id === clientId);
} 