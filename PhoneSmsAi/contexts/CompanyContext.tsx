import React, { createContext, useContext, useEffect } from 'react';
import { useCompanyStore } from '../src/stores/CompanyStore';
import { useLocalSearchParams } from 'expo-router';
import { Company, UpdateCompanyData } from '../src/types';

interface CompanyContextType {
  company: Company | null;
  updateCompany: (data: UpdateCompanyData) => Promise<void>;
  error: string | null;
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

export function CompanyProvider({ children }: { children: React.ReactNode }) {
  const store = useCompanyStore();
  const { company } = store;

  // Fetch company data when needed
  useEffect(() => {
    if (company) {
      store.refreshMetrics(company.id);
    }
  }, [company?.id]);

  return (
    <CompanyContext.Provider value={store}>{children}</CompanyContext.Provider>
  );
}

export function useCompany(): CompanyContextType {
  const context = useContext(CompanyContext);
  if (!context) {
    throw new Error('useCompany must be used within a CompanyProvider');
  }
  return context;
}
