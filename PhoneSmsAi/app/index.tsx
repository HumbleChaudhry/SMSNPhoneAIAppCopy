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
  if (loading || (user && !fetchedCompanies)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#8F0B0B" />
      </View>
    );
  }

  // Determine where to redirect based on authentication and company state
  if (!user) {
    return <Redirect href="/(auth)" />;
  }

  if (company) {
    // User has selected a company, go to dashboard
    return <Redirect href="/(app)/dashboard" />;
  }
}
