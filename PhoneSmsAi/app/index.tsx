import { Redirect } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { useCompanyStore } from '../src/stores/CompanyStore';
import { ActivityIndicator, View } from 'react-native';
import { useEffect, useState } from 'react';

export default function Index() {
  const { user, loading } = useAuth();
  const { company, companyLoading, companies, fetchCompanies } =
    useCompanyStore();
  const [fetchedCompanies, setFetchedCompanies] = useState(false);

  // Fetch companies when component mounts if user is authenticated
  useEffect(() => {
    if (user && !companyLoading && !fetchedCompanies) {
      fetchCompanies().then(() => {
        setFetchedCompanies(true);
      });
    }
  }, [user, companyLoading, fetchedCompanies]);

  // Show loading indicator while initializing
  if (loading || (companyLoading && !fetchedCompanies)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#8F0B0B" />
      </View>
    );
  }

  // Determine where to redirect based on authentication and company state
  let redirectTo = '/(auth)';

  if (user) {
    if (company) {
      // User has selected a company, go to dashboard
      redirectTo = '/(app)/dashboard';
    } else if (companies.length > 0) {
      // User has companies but hasn't selected one, go to company selection
      redirectTo = '/(auth)/company/select';
    } else {
      // User has no companies, go directly to register company page
      redirectTo = '/(auth)/company/register';
    }
  }

  return <Redirect href={redirectTo} />;
}
