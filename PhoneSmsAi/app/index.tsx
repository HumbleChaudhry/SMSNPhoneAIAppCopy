import { Redirect } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { useCompanyStore } from '../src/stores/CompanyStore';
import { ActivityIndicator, View } from 'react-native';

export default function Index() {
  const { user, loading } = useAuth();
  const { company, companyLoading } = useCompanyStore();
  
  // Show loading indicator while initializing
  if (loading || companyLoading) {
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
      redirectTo = '/(app)/dashboard';
    } else {
      redirectTo = '/(auth)/company/select';
    }
  }
  
  return <Redirect href={redirectTo} />;
}
