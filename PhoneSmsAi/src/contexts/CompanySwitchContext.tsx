import React, { createContext, useContext, useState, ReactNode } from 'react';

interface CompanySwitchContextProps {
  isSwitchingCompany: boolean;
  setIsSwitchingCompany: (value: boolean) => void;
}

const CompanySwitchContext = createContext<
  CompanySwitchContextProps | undefined
>(undefined);

export const useCompanySwitch = () => {
  const context = useContext(CompanySwitchContext);
  if (!context) {
    throw new Error(
      'useCompanySwitch must be used within a CompanySwitchProvider'
    );
  }
  return context;
};

interface CompanySwitchProviderProps {
  children: ReactNode;
}

export const CompanySwitchProvider = ({
  children,
}: CompanySwitchProviderProps) => {
  const [isSwitchingCompany, setIsSwitchingCompany] = useState(false);

  return (
    <CompanySwitchContext.Provider
      value={{ isSwitchingCompany, setIsSwitchingCompany }}
    >
      {children}
    </CompanySwitchContext.Provider>
  );
};
