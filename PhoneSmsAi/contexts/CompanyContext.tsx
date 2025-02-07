import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { router } from 'expo-router';

interface Company {
  id: string;
  name: string;
  phone: string;
  address: string;
  business_hours: string;
  service_area: string;
  subscription_tier: string;
  settings: Record<string, any>;
}

interface CompanyContextType {
  company: Company | null;
  loading: boolean;
  error: string | null;
  refreshCompany: () => Promise<void>;
  updateCompany: (data: Partial<Company>) => Promise<void>;
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

export function CompanyProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCompany = async () => {
    try {
      if (!user) return;

      const { data, error: dbError } = await supabase
        .from('companies')
        .select('*')
        .eq('owner_id', user.id)
        .single();

      if (dbError) throw dbError;

      if (!data) {
        // No company found, redirect to company registration
        router.replace('/(app)/company/register');
        return;
      }

      setCompany(data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateCompany = async (data: Partial<Company>) => {
    try {
      if (!company) throw new Error('No company found');

      const { error: dbError } = await supabase
        .from('companies')
        .update(data)
        .eq('id', company.id);

      if (dbError) throw dbError;

      setCompany((prev) => ({ ...prev!, ...data }));
      setError(null);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  useEffect(() => {
    fetchCompany();
  }, [user]);

  const value = {
    company,
    loading,
    error,
    refreshCompany: fetchCompany,
    updateCompany,
  };

  return (
    <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>
  );
}

export function useCompany() {
  const context = useContext(CompanyContext);
  if (context === undefined) {
    throw new Error('useCompany must be used within a CompanyProvider');
  }
  return context;
}
