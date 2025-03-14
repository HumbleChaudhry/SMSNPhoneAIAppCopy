import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useCompanyStore } from '../stores/CompanyStore';
import { useClientStore } from '../stores/ClientStore';

export function useUnreadMessageCount() {
  const [unreadCount, setUnreadCount] = useState(0);
  const { company } = useCompanyStore();
  const { clients, fetchClients } = useClientStore();
  
  // Use a dedicated function to calculate the count from client data
  const calculateUnreadCount = () => {
    const clientsWithUnread = clients.filter(client => 
      (client.unread_count || 0) > 0
    );
    
    console.log('Unread chats count:', clientsWithUnread.length);
    console.log('Clients with unread:', clientsWithUnread);
    
    return clientsWithUnread.length;
  };
  
  // Set initial count based on loaded clients
  useEffect(() => {
    setUnreadCount(calculateUnreadCount());
  }, [clients]);
  
  // Set up realtime tracking of changes
  useEffect(() => {
    if (!company?.id) return;
    
    console.log('Setting up unread count realtime tracking');
    
    // Track client updates for unread count changes
    const clientsSubscription = supabase
      .channel('clients-unread-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'clients',
        filter: `company_id=eq.${company.id}`,
      }, () => {
        // Fetch latest client data when any client changes
        fetchClients().then(() => {
          setUnreadCount(calculateUnreadCount());
        });
      })
      .subscribe();
      
    // Also track message reads to ensure counts are updated
    const messagesSubscription = supabase
      .channel('messages-read-changes')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        filter: `company_id=eq.${company.id} AND direction=eq.inbound`,
      }, () => {
        // Fetch latest client data when messages are marked as read
        fetchClients().then(() => {
          setUnreadCount(calculateUnreadCount());
        });
      })
      .subscribe();
      
    return () => {
      clientsSubscription.unsubscribe();
      messagesSubscription.unsubscribe();
    };
  }, [company?.id]);
  
  return unreadCount;
} 