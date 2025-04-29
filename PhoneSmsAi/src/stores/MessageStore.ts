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
  fetchMessages: (limit?: number, offset?: number, clientId?: string) => Promise<boolean>;
  sendMessage: (content: string, clientId: string) => Promise<void>;
  subscribeToMessages: () => void;
  unsubscribeFromMessages: () => void;
  retryMessage: (messageId: string) => Promise<void>;
  updateMessageStatus: (messageId: string, status: Message['status']) => Promise<void>;
  reassignMessages: (oldClientId: string, newClientId: string) => Promise<void>;
  loadMoreMessages: (clientId: string, limit?: number) => Promise<boolean>;
  clearMessages: () => void;
  markMessagesAsRead: (phoneNumber: string) => Promise<void>;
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
            
            // Add inbound message to store
            set(state => ({
              ...state,
              messages: [newMessage, ...state.messages]
            }));
            
            // Only show notification and vibrate for inbound messages
            if (newMessage.direction === 'inbound') {
              console.log('Processing inbound message notification');
              
              // Only show notification if this message is for the currently selected company
              const currentCompany = useCompanyStore.getState().company;
              if (!currentCompany || currentCompany.id !== newMessage.company_id) {
                console.log('Message is for a different company than currently selected, skipping notification');
                return;
                }
              
              // Check if message notifications are enabled
              let messageNotificationsEnabled = true;
              try {
                const savedValue = await AsyncStorage.getItem(MESSAGE_NOTIFICATIONS_KEY);
                if (savedValue !== null) {
                  messageNotificationsEnabled = savedValue === 'true';
                }
              } catch (error) {
                console.error('Error loading notification preferences:', error);
              }
              
              // Find client to get the name and check AI settings
              const allClients = useClientStore.getState().clients;
              const phoneNumber = newMessage.from_number;
              const client = allClients.find(c => c.phone === phoneNumber);
              
              // Determine if AI is enabled for this client
              const aiEnabled = client?.preferences?.aiAutoResponseEnabled !== false;
              const flaggedForHumanAttention = newMessage.metadata?.intent === 'needs_human' || 
                                              newMessage.body.includes('human assistant will help you');
              
              console.log('AI enabled for client:', aiEnabled, 'Flagged for human attention:', flaggedForHumanAttention);
              
              // Always update unread status regardless of notification settings
              try {
                const clientStore = useClientStore.getState();
                console.log('ClientStore accessed:', clientStore.clients.length);
                
                const messageClient = clientStore.clients.find(c => c.id === newMessage.client_id);
                console.log('Client found:', messageClient?.id, messageClient?.name);
                
                if (messageClient) {
                  console.log('Updating client with unread message');
                  // Only update last_message and unread_count - REMOVED has_unread field
                  clientStore.directUpdateClient({
                    ...messageClient,
                    last_message: newMessage.body,
                    unread_count: (messageClient.unread_count || 0) + 1,
                    // If flagged for human attention, disable AI responses temporarily
                    preferences: flaggedForHumanAttention ? 
                      { ...messageClient.preferences, aiAutoResponseEnabled: false } : 
                      messageClient.preferences
                  });
                  console.log('Client updated with unread status');
                }
              } catch (err) {
                console.error('Client update error:', err);
              }

              // Only show system notifications if AI is disabled OR it's flagged for human attention  
              if (!aiEnabled || flaggedForHumanAttention) {
                // Vibrate device if the app is in foreground
                if (AppState.currentState === 'active' && Platform.OS !== 'web') {
                  try {
                    Vibration.vibrate([0, 200, 100, 200]);
                    console.log('Device vibration triggered');
                  } catch (err) {
                    console.error('Vibration error:', err);
                  }
                }
                  
                // Only proceed if message notifications are enabled
                if (messageNotificationsEnabled) {
                  try {
                    // Schedule system notifications
                    await Notifications.scheduleNotificationAsync({
                      content: {
                        title: flaggedForHumanAttention 
                          ? `🔔 ${client?.name || 'Human attention needed'}`
                          : (client?.name || 'New Message'),
                        body: newMessage.body.substring(0, 100) + (newMessage.body.length > 100 ? '...' : ''),
                        data: client 
                          ? { clientId: client.id } 
                          : { phoneNumber: phoneNumber },
                      },
                      trigger: null, // Send immediately
                    });
                    console.log('System notification sent for new message');
                  } catch (err) {
                    console.error('Notification error:', err);
                  }
                }
              } else {
                console.log('Suppressing notification because AI auto-response is enabled for this client');
              }
                
              console.log('Notification handling complete for new message');
            }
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
    // Keep tempId outside try/catch
    const tempId = generateTempId();
    
    try {
      console.log('Sending message:', { content, clientId });
      
      // Get company ID
      const companyId = useCompanyStore.getState().company?.id;
      if (!companyId) throw new Error('No company selected');
      
      // Determine if this is a phone number
      const isPhoneNumber = clientId.startsWith('+');
      
      // Get company's Twilio phone number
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
        // For raw phone numbers that aren't clients yet, use the send-sms endpoint
        const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/webhook/send-sms`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            to: clientId,
            from: fromNumber, 
            body: content,
            clientId: null,
            companyId,
            apiKey: process.env.EXPO_PUBLIC_TWILIO_API_KEY || 'default-key',
          }),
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
                }
              : m
          ),
        }));

      return responseData;
    } catch (error) {
      console.error('Error sending message:', error);
      
      // Update the optimistic message with error status
      set(state => ({
        messages: state.messages.map(m => 
          m.id === tempId
            ? { 
                ...m, 
                status: 'error',
                error: error instanceof Error ? error.message : 'Failed to send message' 
              }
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
  },

  // Function to mark all messages from a phone number as read
  markMessagesAsRead: async (phoneNumber: string) => {
    try {
      const now = new Date().toISOString();
      const { company } = useCompanyStore.getState();
      const { clients } = useClientStore.getState();
      
      if (!company) {
        console.error('No company selected, cannot mark messages as read');
        return;
      }
      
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
      }
    } catch (error) {
      console.error('Error in markMessagesAsRead:', error);
      // Refresh messages to ensure consistency
      await get().fetchMessages();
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