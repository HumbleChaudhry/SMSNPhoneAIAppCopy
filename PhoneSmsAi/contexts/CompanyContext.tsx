import React, { createContext, useContext, useEffect } from 'react';
import { useCompanyStore } from '../src/stores/CompanyStore';
import { useLocalSearchParams } from 'expo-router';

const CompanyContext = createContext<ReturnType<typeof useCompanyStore>>(null!);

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

export function useCompany() {
  return useContext(CompanyContext);
}
