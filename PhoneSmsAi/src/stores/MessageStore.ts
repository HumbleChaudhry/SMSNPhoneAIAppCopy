import { create } from 'zustand';
import { supabase } from '../../lib/supabase';
import { messageService } from '../services/message.service';
import { useToastStore } from '../components/Toast';
import { Platform, Vibration, AppState } from 'react-native';
import { useClientStore } from './ClientStore';
import { useCompanyStore } from './CompanyStore';
import { PostgrestError } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';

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
    intent?: string;
  };
  company_id: string;
  status?: 'pending' | 'sent' | 'delivered' | 'failed' | 'sending';
  error?: string | null;
  retry_count?: number;
}

// Define subscription type for better type safety
interface MessageSubscription {
  channel: any; // Supabase channel
  responseListener?: any; // Notification response listener
}

interface MessageState {
  messages: Message[];
  loading: boolean;
  error: string | null;
  messageSubscription: MessageSubscription | null;
}

interface MessageActions {
  fetchMessages: (limit?: number, offset?: number, clientId?: string, forceRefresh?: boolean) => Promise<boolean>;
  sendMessage: (content: string, clientId: string) => Promise<void>;
  subscribeToMessages: () => void;
  unsubscribeFromMessages: () => void;
  retryMessage: (messageId: string) => Promise<void>;
  updateMessageStatus: (messageId: string, status: Message['status']) => Promise<void>;
  reassignMessages: (oldClientId: string, newClientId: string) => Promise<void>;
  loadMoreMessages: (clientId: string, limit?: number) => Promise<boolean>;
  clearMessages: () => void;
  markMessagesAsRead: (idOrPhone: string) => Promise<void>;
  refreshClientAssociations: () => Promise<void>;
}

type MessageStore = MessageState & MessageActions;

// Constants for notification settings
const MESSAGE_NOTIFICATIONS_KEY = 'message_notifications';

// Configure notifications handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const useMessageStore = create<MessageStore>((set, get) => ({
  messages: [],
  loading: false,
  error: null,
  messageSubscription: null,

  clearMessages: () => {
    set({ messages: [], loading: false, error: null });
    console.log('Messages cleared');
  },

  fetchMessages: async (limit = 9999, offset = 0, clientId?: string, forceRefresh = false) => {
    try {
      // Only show loading indicator if this isn't a background refresh
      if (!forceRefresh) {
        set({ loading: true, error: null });
      }
      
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
    
    // Register notification response handler for tapping on notifications
    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      console.log('Notification tapped, data:', data);
      
      // Navigate to the chat screen using the client ID or phone number
      if (data.clientId) {
        // Use Linking to navigate to the correct screen
        Linking.openURL(`${Linking.createURL('/messages/')}${data.clientId}`);
      } else if (data.phoneNumber) {
        Linking.openURL(`${Linking.createURL('/messages/')}${data.phoneNumber}`);
      }
    });
    
    const channel = supabase
      .channel('messages-channel')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
        },
        async (payload) => {
          console.log('Received real-time message update:', payload);
          
          // Check if we should process this message
          const companyId = useCompanyStore.getState().company?.id;
          if (!companyId) {
            console.log('No company selected, ignoring message update');
            return;
          }

          // Only process messages for the current company
          if (payload.new && typeof payload.new === 'object' && 'company_id' in payload.new && payload.new.company_id !== companyId) {
            console.log('Message is for a different company, ignoring');
            return;
          }
          
          // We'll handle three types of events
          if (payload.eventType === 'INSERT') {
            console.log('New message received:', payload.new);
            
            // Make sure payload.new is properly typed as Message
            const newMessage: Message = {
              id: payload.new.id,
              client_id: payload.new.client_id,
              body: payload.new.body,
              direction: payload.new.direction as 'inbound' | 'outbound',
              created_at: payload.new.created_at,
              from_number: payload.new.from_number,
              to_number: payload.new.to_number,
              read_at: payload.new.read_at,
              metadata: payload.new.metadata,
              company_id: payload.new.company_id,
              status: payload.new.status as Message['status'],
              error: payload.new.error,
              retry_count: payload.new.retry_count
            };
            
            // Check if this message is already in the store
            const existingMessage = get().messages.find(msg => msg.id === newMessage.id);
            if (existingMessage) {
              console.log('Message already exists in store, skipping:', newMessage.id);
              return;
            }
            
            // Force fetch messages immediately for any messages - both inbound and outbound
            // This ensures we catch AI-generated responses and messages with null client_id
            if (newMessage.direction === 'inbound' || newMessage.direction === 'outbound') {
              console.log('Refreshing messages after receiving a new message');
              await get().fetchMessages();
              return;
            }
          } else if (payload.eventType === 'UPDATE') {
            // Handle message updates (e.g., read status changes)
            console.log('Message updated:', payload.new);
            
            // Update the message in the store
            set(state => ({
              ...state,
              messages: state.messages.map(msg => 
                msg.id === payload.new.id ? {...msg, ...payload.new} : msg
              )
            }));
          }
        }
      )
      .subscribe((status) => {
        console.log('Supabase real-time subscription status:', status);
      });
    
    // Store the channel and response listener for cleanup
    set({ messageSubscription: { channel, responseListener } });
  },

  unsubscribeFromMessages: () => {
    const { messageSubscription } = get();
    if (messageSubscription) {
      console.log('Cleaning up message subscription');
      messageSubscription.channel.unsubscribe();
      
      // Remove the notification response listener
      if (messageSubscription.responseListener) {
        // The proper way to remove an Expo notification subscription
        messageSubscription.responseListener.remove();
      }
      
      set({ messageSubscription: null });
    }
  },

  sendMessage: async (content: string, clientId: string) => {
    const companyId = useCompanyStore.getState().company?.id;
    if (!companyId) throw new Error('No company selected');
    
    // Generate a temporary ID for optimistic updates
    const tempId = `temp-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    
    try {
      // Create an optimistic message that will be replaced with the real one
      set(state => ({
        messages: [
          {
            id: tempId,
            body: content,
            direction: 'outbound',
            created_at: new Date().toISOString(),
            status: 'sending',
            client_id: clientId.startsWith('+') ? null : clientId, // Explicitly set client_id to null for phone numbers
            company_id: companyId,
            from_number: useCompanyStore.getState().company?.twilio_phone_number,
            to_number: clientId.startsWith('+') ? clientId : undefined // Use undefined instead of null
          } as Message,
          ...state.messages
        ]
      }));
      
      let responseData: any = null;
      
      // If clientId looks like a phone number, use direct send API
      if (clientId.startsWith('+')) {
        console.log(`Sending message directly to phone number: ${clientId}`);
        
        const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/webhook/send-sms`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            apiKey: process.env.EXPO_PUBLIC_SMS_API_KEY,
            to: clientId,
            body: content,
            companyId,
            clientId: null // Explicitly set to null for unknown numbers
          })
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`API error: ${response.status} ${errorText}`);
        }
        
        responseData = await response.json();
      } else {
        // For actual clients with IDs, use the messages endpoint for proper delivery status
        const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            body: content,
            client_id: clientId,
            company_id: companyId
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`API error: ${response.status} ${errorText}`);
        }

        responseData = await response.json();
      }

      // Update optimistic message in state with actual message ID
      set(state => ({
        messages: state.messages.map(m => 
          m.id === tempId
            ? {
                ...m, 
                status: 'sent',
                id: responseData?.id || m.id,
                message_id: responseData?.twilio_sid || responseData?.messageId || null
              } as Message
            : m
        ),
      }));

      // Schedule a refresh to catch any potential responses quickly
      setTimeout(async () => {
        console.log('Refreshing messages after send to catch AI responses');
        await get().fetchMessages();
        
        // Schedule another refresh after 3 seconds to catch delayed AI responses
        setTimeout(async () => {
          console.log('Second refresh for delayed AI responses');
          await get().fetchMessages();
        }, 3000);
      }, 1000);

      return responseData;
    } catch (error) {
      console.error('Error sending message:', error);
      
      // Update the optimistic message with error status
      set(state => ({
        messages: state.messages.map(m => 
          m.id === tempId
            ? { 
                ...m, 
                status: 'failed',
                error: error instanceof Error ? error.message : 'Failed to send message' 
              } as Message
            : m
        ),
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
      console.log(`Loading more messages for phone number: ${clientId}`);
      
      // Filter messages for this phone number
      const clientMessages = messages.filter((msg: Message) => {
        const fromNumber = String(msg.from_number || msg.metadata?.from || '');
        const toNumber = String(msg.to_number || msg.metadata?.to || '');
        return (msg.direction === 'inbound' && fromNumber === clientId) || 
               (msg.direction === 'outbound' && toNumber === clientId);
      });

      // If we have no messages yet, just load the first page with a specific phone number query
      if (clientMessages.length === 0) {
        try {
          console.log(`No existing messages found for ${clientId}, fetching initial batch`);
          // IMPORTANT: We need to query messages that are explicitly linked to this phone
          // number or have null client_id (for unknown numbers)
          const { data, error } = await supabase
            .from('messages')
            .select('*')
            .eq('company_id', companyId)
            .or(`from_number.eq.${clientId},to_number.eq.${clientId}`)
            .order('created_at', { ascending: false })
            .limit(limit);

          if (error) throw error as PostgrestError;

          if (data) {
            // Log message details for debugging
            console.log(`Fetched ${data.length} messages for ${clientId}. First message:`, 
              data.length > 0 ? {
                id: data[0].id,
                client_id: data[0].client_id,
                from: data[0].from_number,
                to: data[0].to_number,
                body: data[0].body?.substring(0, 20) + '...'
              } : 'No messages'
            );
            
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
      console.log(`Oldest message for ${clientId}:`, {
        id: oldestMessage.id,
        created_at: oldestMessage.created_at,
        client_id: oldestMessage.client_id
      });

      try {
        // Find messages older than the oldest one we have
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
          console.log(`Fetched ${data.length} older messages for ${clientId}`);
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
  },

  // Enhanced markMessagesAsRead function to handle both client IDs and phone numbers
  markMessagesAsRead: async (idOrPhone: string) => {
    if (!idOrPhone) {
      console.error('markMessagesAsRead: No ID or phone number provided');
      return;
    }
    
    const company = useCompanyStore.getState().company;
    if (!company || !company.id) {
      console.error('markMessagesAsRead: No active company');
      return;
    }
    
    try {
      const now = new Date().toISOString();
      console.log(`Marking messages as read for: ${idOrPhone}`);
      
      // Determine if idOrPhone is a UUID (client ID) or a phone number
      const isPhoneNumber = idOrPhone.startsWith('+');
      const clients = useClientStore.getState().clients;
      
      if (isPhoneNumber) {
        const phoneNumber = idOrPhone;
        
        // Check if this phone number has AI auto-responses enabled
        const client = clients.find(c => c.phone === phoneNumber);
        if (client?.preferences?.aiAutoResponseEnabled === true) {
          console.log(`Skipping marking messages as read for ${phoneNumber} - AI responses enabled`);
          return; // Skip updating read status for AI-handled conversations
        }
        
        // First update in local state immediately for responsive UI
        set(state => {
          // Create a new messages array with updated read_at
          const updatedMessages = state.messages.map(msg => {
            // Check if this is an inbound message from the target phone number
            if (msg.direction === 'inbound' && 
                msg.from_number === phoneNumber && 
                !msg.read_at &&
                msg.company_id === company.id) {
              return { ...msg, read_at: now };
            }
            return msg;
          });
          
          // Return updated state
          return { messages: updatedMessages };
        });
        
        // Then update in the database
        const { error } = await supabase
          .from('messages')
          .update({ read_at: now })
          .eq('company_id', company.id)
          .eq('from_number', phoneNumber)
          .eq('direction', 'inbound')
          .is('read_at', null);
        
        if (error) {
          console.error('Error marking messages as read:', error);
          // If there was an error, refresh the messages to get the correct state
          await get().fetchMessages();
        } else {
          console.log(`Successfully marked messages from ${phoneNumber} as read`);
          
          // Also update the client's unread count if it exists
          if (client && client.id) {
            const { error: clientError } = await supabase
              .from('clients')
              .update({ unread_count: 0 })
              .eq('id', client.id);
              
            if (clientError) {
              console.error(`Error updating unread count for client ${client.id}:`, clientError);
            }
          }
        }
      } else {
        // It's a client ID
        const clientId = idOrPhone;
        const client = clients.find(c => c.id === clientId);
        
        if (client?.preferences?.aiAutoResponseEnabled === true) {
          console.log(`Skipping marking messages as read for client ${clientId} - AI responses enabled`);
          return;
        }
        
        // First update in local state
        set(state => {
          const updatedMessages = state.messages.map(msg => {
            if (msg.direction === 'inbound' && 
                msg.client_id === clientId && 
                !msg.read_at &&
                msg.company_id === company.id) {
              return { ...msg, read_at: now };
            }
            return msg;
          });
          
          return { messages: updatedMessages };
        });
        
        // Then update in database
        const { error } = await supabase
          .from('messages')
          .update({ read_at: now })
          .eq('company_id', company.id)
          .eq('client_id', clientId)
          .eq('direction', 'inbound')
          .is('read_at', null);
          
        if (error) {
          console.error(`Error marking messages as read for client ${clientId}:`, error);
          await get().fetchMessages();
        } else {
          console.log(`Successfully marked messages for client ${clientId} as read`);
          
          // Reset the client's unread count
          const { error: clientError } = await supabase
            .from('clients')
            .update({ unread_count: 0 })
            .eq('id', clientId);
            
          if (clientError) {
            console.error(`Error updating unread count for client ${clientId}:`, clientError);
          }
        }
      }
      
      // After marking as read, refresh the client list to update unread badges
      await useClientStore.getState().fetchClients();
      
    } catch (error) {
      console.error('Error in markMessagesAsRead:', error);
      // Refresh messages to ensure consistency
      await get().fetchMessages();
    }
  },

  // Add the refreshClientAssociations action to the store
  refreshClientAssociations: async () => {
    console.log('Refreshing client associations for messages');
    
    try {
      // Use our new database function to find unassociated messages
      const { data: orphanedMessages, error } = await supabase
        .rpc('find_unassociated_messages')
        .limit(100);  // Process in batches of 100
      
      if (error) {
        console.error('Error fetching unassociated messages:', error);
        return;
      }
      
      console.log(`Found ${orphanedMessages?.length || 0} messages with missing client_id`);
      
      if (!orphanedMessages || orphanedMessages.length === 0) return;
      
      // Process each orphaned message
      for (const msg of orphanedMessages) {
        // For outbound messages, the to_number is the client's phone
        // For inbound messages, the from_number is the client's phone
        const phoneNumber = msg.direction === 'inbound' 
          ? msg.from_number
          : msg.to_number;
        
        if (!phoneNumber) continue;
        
        // Use our database function to find client by phone number
        const { data: foundClient, error: clientError } = await supabase
          .rpc('find_client_by_phone_number', {
            phone_number: phoneNumber,
            company_id_param: msg.company_id
          })
          .single();
        
        if (clientError) {
          console.log(`No client found for phone ${phoneNumber}`);
          continue;
        }
        
        if (foundClient && typeof foundClient === 'object' && 'id' in foundClient) {
          console.log(`Found client ${foundClient.id} for phone ${phoneNumber}`);
          
          try {
            // Update the message with the client ID in the database
            const { error: updateError } = await supabase
              .from('messages')
              .update({ client_id: foundClient.id })
              .eq('id', msg.id);
            
            if (updateError) {
              console.error(`Error updating message ${msg.id} with client ${foundClient.id}:`, updateError);
            } else {
              console.log(`Successfully associated message ${msg.id} with client ${foundClient.id}`);
              
              // Update the local message store to reflect the change
              get().updateMessageStatus(msg.id, 'delivered');
            }
          } catch (error) {
            console.error(`Error updating client association for message ${msg.id}:`, error);
          }
        }
      }
      
      // Refresh messages to ensure we have the latest data
      await get().fetchMessages(9999, 0, undefined, true);
    } catch (err) {
      console.error('Error in refreshClientAssociations:', err);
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

// Add helper method after generateTempId
function findClientByPhone(phoneNumber: string | null | undefined): { id: string; phone: string } | null {
  if (!phoneNumber) return null;
  
  // Normalize phone number for consistent comparisons
  const normalizedPhone = normalizePhoneNumber(phoneNumber);
  if (!normalizedPhone) return null;
  
  // Get clients from store
  const clients = useClientStore.getState().clients;
  
  // Find client with matching phone
  const client = clients.find(c => normalizePhoneNumber(c.phone) === normalizedPhone);
  
  return client ? { id: client.id, phone: client.phone } : null;
}

// Add a new function to automatically refresh messages when needed after delays
export async function refreshMessagesAfterDelay(clientIdOrPhone?: string, initialDelay = 1000) {
  console.log('Scheduling message refresh after delay:', initialDelay);
  
  const messageStore = useMessageStore.getState();
  
  // Set up a series of refreshes with increasing delays
  const delays = [initialDelay, 3000, 5000];
  
  for (let i = 0; i < delays.length; i++) {
    await new Promise(resolve => setTimeout(resolve, delays[i]));
    console.log(`Performing scheduled refresh #${i+1}`);
    
    try {
      await messageStore.fetchMessages(9999, 0, clientIdOrPhone, true);
    } catch (error) {
      console.error(`Error in scheduled refresh #${i+1}:`, error);
    }
  }
}

// Add a new action to refresh client associations
export const refreshClientAssociations = async () => {
  console.log('Refreshing client associations for messages');
  const store = useMessageStore.getState();
  const messages = store.messages;
  
  // Look for messages with null client_id but with phone numbers
  const orphanedMessages = messages.filter(msg => 
    msg.client_id === null && 
    (msg.from_number || msg.to_number || msg.metadata?.from || msg.metadata?.to)
  );
  
  console.log(`Found ${orphanedMessages.length} messages with missing client_id`);
  
  if (orphanedMessages.length === 0) return;
  
  // Process each orphaned message
  for (const msg of orphanedMessages) {
    // For outbound messages, the to_number is the client's phone
    // For inbound messages, the from_number is the client's phone
    const phoneNumber = msg.direction === 'inbound' 
      ? msg.from_number
      : msg.to_number;
    
    if (!phoneNumber) continue;
    
    // Use our database function to find client by phone number
    const { data: foundClient, error: clientError } = await supabase
      .rpc('find_client_by_phone_number', {
        phone_number: phoneNumber,
        company_id_param: msg.company_id
      })
      .single();
    
    if (clientError) {
      console.log(`No client found for phone ${phoneNumber}`);
      continue;
    }
    
    if (foundClient && typeof foundClient === 'object' && 'id' in foundClient) {
      console.log(`Found client ${foundClient.id} for phone ${phoneNumber}`);
      
      try {
        // Update the message with the client ID in the database
        const { error: updateError } = await supabase
          .from('messages')
          .update({ client_id: foundClient.id })
          .eq('id', msg.id);
        
        if (updateError) {
          console.error(`Error updating message ${msg.id} with client ${foundClient.id}:`, updateError);
        } else {
          console.log(`Successfully associated message ${msg.id} with client ${foundClient.id}`);
          
          // Update the local message store to reflect the change
          store.updateMessageStatus(msg.id, 'delivered');
        }
      } catch (error) {
        console.error(`Error updating client association for message ${msg.id}:`, error);
      }
    }
  }
  
  // Refresh messages to ensure we have the latest data
  await store.fetchMessages(9999, 0, undefined, true);
}; 