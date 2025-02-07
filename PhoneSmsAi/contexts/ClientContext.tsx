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
  const { company } = useCompany();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchClients = async () => {
    try {
      if (!company) return;

      const { data, error: dbError } = await supabase
        .from('clients')
        .select('*')
        .eq('company_id', company.id)
        .order('name');

      if (dbError) throw dbError;

      setClients(data || []);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addClient = async (data: Omit<Client, 'id'>) => {
    try {
      if (!company) throw new Error('No company found');

      const { error: dbError } = await supabase.from('clients').insert([
        {
          ...data,
          company_id: company.id,
        },
      ]);

      if (dbError) throw dbError;

      await fetchClients();
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const updateClient = async (id: string, data: Partial<Client>) => {
    try {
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
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const deleteClient = async (id: string) => {
    try {
      const { error: dbError } = await supabase
        .from('clients')
        .delete()
        .eq('id', id);

      if (dbError) throw dbError;

      setClients((prev) => prev.filter((client) => client.id !== id));
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const searchClients = async (query: string) => {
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
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    if (company) {
      fetchClients();
    }
  }, [company]);

  const value = {
    clients,
    loading,
    error,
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
