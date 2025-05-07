import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useCompany } from './CompanyContext';

interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  last_contact: string;
  next_contact: string;
  notes: string;
  status: string;
  tags: string[];
  metadata: Record<string, any>;
}

// Define a ClientData type for client creation/update
interface ClientData {
  name: string;
  email?: string;
  phone: string;
  address?: string;
  notes?: string;
  status?: string;
  tags?: string[];
  metadata?: Record<string, any>;
  company_id?: string;
  [key: string]: any; // Allow additional properties
}

interface ClientContextType {
  clients: Client[];
  loading: boolean;
  error: string | null;
  refreshClients: () => Promise<void>;
  addClient: (data: ClientData) => Promise<any>;
  updateClient: (id: string, data: Partial<Client>) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  searchClients: (query: string) => Promise<void>;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

// Helper function to normalize phone numbers
const normalizePhoneNumber = (phone: string): string => {
  // Strip all non-digit characters
  return phone.replace(/\D/g, '');
};

export function ClientProvider({ children }: { children: React.ReactNode }) {
  const {
    company,
    error: companyError,
  } = useCompany();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentSearchQuery, setCurrentSearchQuery] = useState<string>('');

  const fetchClients = async () => {
    try {
      setLoading(true);
      setError(null);

      // If there's no company, clear clients and return without error
      if (!company) {
        setClients([]);
        setLoading(false);
        return;
      }

      // If there's a current search query, use that, otherwise fetch all clients
      if (currentSearchQuery) {
        await performSearch(currentSearchQuery);
      } else {
        const { data, error: dbError } = await supabase
          .from('clients')
          .select('*')
          .eq('company_id', company.id)
          .order('name');

        if (dbError) {
          // Check if the error is because the table doesn't exist
          if (dbError.code === '42P01') {
            setError('Database setup required. Please contact support.');
            return;
          }
          throw dbError;
        }

        setClients(data || []);
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Error fetching clients:', err);
    } finally {
      setLoading(false);
    }
  };

  const performSearch = async (query: string) => {
    try {
      if (!company) return;

      const { data, error: dbError } = await supabase
        .from('clients')
        .select('*')
        .eq('company_id', company.id)
        .or(
          `name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%`
        )
        .order('name');

      if (dbError) throw dbError;

      setClients(data || []);
    } catch (err: any) {
      setError(err.message);
      console.error('Error searching clients:', err);
    }
  };

  const addClient = async (data: ClientData) => {
    try {
      // Normalize the phone number
      const normalizedPhone = normalizePhoneNumber(data.phone);
      
      // Check if a client with this phone number already exists
      const { data: existingClient } = await supabase
        .from('clients')
        .select('id')
        .eq('normalized_phone', normalizedPhone)
        .single();

      if (existingClient) {
        // Update existing client
        const { data: updatedClient, error } = await supabase
          .from('clients')
          .update({
            name: data.name,
            email: data.email,
            phone: data.phone,
            // ... other fields
          })
          .eq('id', existingClient.id)
          .select()
          .single();

        if (error) throw error;
        
        // Update messages to link to this client
        await supabase
          .from('messages')
          .update({ client_id: existingClient.id })
          .eq('from_number', normalizedPhone);

        return updatedClient;
      } else {
        // Create new client
        const { data: newClient, error } = await supabase
          .from('clients')
          .insert({
            ...data,
            normalized_phone: normalizedPhone,
          })
          .select()
          .single();

        if (error) throw error;

        // Update any existing messages from this number
        await supabase
          .from('messages')
          .update({ client_id: newClient.id })
          .eq('from_number', normalizedPhone);

        return newClient;
      }
    } catch (error) {
      console.error('Error in addClient:', error);
      throw error;
    }
  };

  const updateClient = async (id: string, data: Partial<Client>) => {
    try {
      setError(null);
      const { error: dbError } = await supabase
        .from('clients')
        .update(data)
        .eq('id', id);

      if (dbError) throw dbError;

      // We'll let the realtime subscription handle the update
    } catch (err: any) {
      setError(err.message);
      console.error('Error updating client:', err);
      throw err;
    }
  };

  const deleteClient = async (id: string) => {
    try {
      setError(null);
      const { error: dbError } = await supabase
        .from('clients')
        .delete()
        .eq('id', id);

      if (dbError) throw dbError;

      // We'll let the realtime subscription handle the removal
    } catch (err: any) {
      setError(err.message);
      console.error('Error deleting client:', err);
      throw err;
    }
  };

  const searchClients = async (query: string) => {
    try {
      setError(null);
      setCurrentSearchQuery(query);
      await performSearch(query);
    } catch (err: any) {
      setError(err.message);
      console.error('Error searching clients:', err);
    }
  };

  // Set up realtime subscriptions
  useEffect(() => {
    if (!company) return;

    // Subscribe to changes on the clients table for this company
    const subscription = supabase
      .channel('clients-changes')
      .on('postgres_changes', 
        {
          event: '*',  // Listen for all events (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'clients',
          filter: `company_id=eq.${company.id}`,
        }, 
        (payload) => {
          console.log('Realtime update received:', payload);
          
          // Refresh the client list when changes occur
          fetchClients();
        }
      )
      .subscribe();

    // Cleanup subscription on unmount
    return () => {
      supabase.removeChannel(subscription);
    };
  }, [company]);

  // Initial data fetch
  useEffect(() => {
    fetchClients();
  }, [company, companyError]);

  const value = {
    clients,
    loading,
    error: error || companyError,
    refreshClients: fetchClients,
    addClient,
    updateClient,
    deleteClient,
    searchClients,
  };

  return (
    <ClientContext.Provider value={value}>{children}</ClientContext.Provider>
  );
}

export function useClients() {
  const context = useContext(ClientContext);
  if (context === undefined) {
    throw new Error('useClients must be used within a ClientProvider');
  }
  return context;
}
