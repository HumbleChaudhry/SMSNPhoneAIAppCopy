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

interface ClientContextType {
  clients: Client[];
  loading: boolean;
  error: string | null;
  refreshClients: () => Promise<void>;
  addClient: (data: Omit<Client, 'id'>) => Promise<void>;
  updateClient: (id: string, data: Partial<Client>) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  searchClients: (query: string) => Promise<void>;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export function ClientProvider({ children }: { children: React.ReactNode }) {
  const {
    company,
    loading: companyLoading,
    error: companyError,
  } = useCompany();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchClients = async () => {
    try {
      setLoading(true);
      setError(null);

      // Don't fetch if company is still loading
      if (companyLoading) return;

      // If there's no company, clear clients and return without error
      if (!company) {
        setClients([]);
        setLoading(false);
        return;
      }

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
    } catch (err: any) {
      setError(err.message);
      console.error('Error fetching clients:', err);
    } finally {
      setLoading(false);
    }
  };

  const addClient = async (data: FormData) => {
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

      setClients((prev) =>
        prev.map((client) =>
          client.id === id ? { ...client, ...data } : client
        )
      );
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

      setClients((prev) => prev.filter((client) => client.id !== id));
    } catch (err: any) {
      setError(err.message);
      console.error('Error deleting client:', err);
      throw err;
    }
  };

  const searchClients = async (query: string) => {
    try {
      setError(null);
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

  useEffect(() => {
    fetchClients();
  }, [company, companyLoading, companyError]);

  const value = {
    clients,
    loading: loading || companyLoading,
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
