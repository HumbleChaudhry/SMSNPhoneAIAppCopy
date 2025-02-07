import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { router, usePathname } from 'expo-router';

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
  const pathname = usePathname();

  const fetchCompany = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!user) {
        setCompany(null);
        return;
      }

      const { data, error: dbError } = await supabase
        .from('companies')
        .select('*')
        .eq('owner_id', user.id)
        .single();

      if (dbError) {
        // Handle the specific "no rows" error gracefully
        if (dbError.code === 'PGRST116') {
          // No company found, but this is an expected state
          setCompany(null);
          // Only redirect if we're not already on the registration page and if we're mounted
          if (!pathname?.includes('/clients/company/register') && pathname) {
            try {
              router.push('/(app)/clients/company/register');
            } catch (err) {
              console.warn('Navigation failed:', err);
            }
          }
          return;
        }

        // Handle other database errors
        if (dbError.code === '42P01') {
          setError('Database setup required. Please contact support.');
          return;
        }
        throw dbError;
      }

      setCompany(data);
    } catch (err: any) {
      setError(err.message);
      console.error('Error fetching company:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateCompany = async (data: Partial<Company>) => {
    try {
      setError(null);
      if (!company) throw new Error('No company found');

      const { error: dbError } = await supabase
        .from('companies')
        .update(data)
        .eq('id', company.id);

      if (dbError) throw dbError;

      setCompany((prev) => ({ ...prev!, ...data }));
    } catch (err: any) {
      setError(err.message);
      console.error('Error updating company:', err);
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
