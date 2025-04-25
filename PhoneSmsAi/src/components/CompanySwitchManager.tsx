import { useEffect } from 'react';
import { registerCompanySwitchSetter } from '../utils/companyUtils';
import { useCompanySwitch } from '../contexts/CompanySwitchContext';

export const CompanySwitchManager = () => {
  const { setIsSwitchingCompany } = useCompanySwitch();

  useEffect(() => {
    // Register the setter function with the utils so it can be called from there
    registerCompanySwitchSetter(setIsSwitchingCompany);

    // This component doesn't need cleanup as the setter should be available
    // for the entire lifecycle of the app
  }, [setIsSwitchingCompany]);

  // This component doesn't render anything
  return null;
};
