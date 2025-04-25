import { useEffect, useState, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useCompanyStore } from '../stores/CompanyStore';
import { useMessageStore } from '../stores/MessageStore';
import { useClientStore } from '../stores/ClientStore';

export function useUnreadMessageCount() {
  const [unreadCount, setUnreadCount] = useState(0);
  const { company } = useCompanyStore();
  const { messages } = useMessageStore();
  const { clients } = useClientStore();
  const isRefreshing = useRef(false);
  
  // Calculate the count from messages' read_at field
  const calculateUnreadCount = () => {
    if (!company || !messages.length) return 0;
    
    // Count unique phone numbers that have unread messages
    const phoneNumbersWithUnread = new Set();
    
    // Keep track of which phone numbers have AI enabled
    const phoneNumbersWithAI = new Set();
    
    // First identify phone numbers with AI enabled
    clients.forEach(client => {
      if (client.preferences?.aiAutoResponseEnabled === true && client.phone) {
        phoneNumbersWithAI.add(client.phone);
      }
    });
    
    messages.forEach(msg => {
      // Only count inbound messages without read_at for this company
      if (msg.direction === 'inbound' && 
          !msg.read_at && 
          msg.company_id === company.id && 
          msg.from_number) {
        
        // Skip if this phone number has AI auto-responses enabled
        if (phoneNumbersWithAI.has(msg.from_number)) {
          return;
        }
        
        phoneNumbersWithUnread.add(msg.from_number);
      }
    });
    
    return phoneNumbersWithUnread.size;
  };
  
  // Update count based on loaded messages
  useEffect(() => {
    // Only update if there are messages to analyze
    if (messages.length > 0) {
      const newCount = calculateUnreadCount();
      if (unreadCount !== newCount) {
        setUnreadCount(newCount);
        console.log(`[useUnreadMessageCount] Updated unread count to ${newCount}`);
      }
    }
  }, [messages, company?.id, clients]);
  
  // Set up realtime tracking of message changes
  useEffect(() => {
    if (!company?.id) return;
    
    console.log('[useUnreadMessageCount] Setting up message realtime tracking');
    
    // Track message updates for reading status changes
    const messagesSubscription = supabase
      .channel('messages-unread-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'messages',
        filter: `company_id=eq.${company.id}`,
      }, () => {
        // Skip if already refreshing
        if (isRefreshing.current) return;
        
        // Set refreshing flag
        isRefreshing.current = true;
        
        // Fetch latest message data
        useMessageStore.getState().fetchMessages()
          .catch(err => console.error('[useUnreadMessageCount] Error fetching messages:', err))
          .finally(() => {
            isRefreshing.current = false;
          });
      })
      .subscribe();
      
    return () => {
      messagesSubscription.unsubscribe();
    };
  }, [company?.id]);
  
  return unreadCount;
} 