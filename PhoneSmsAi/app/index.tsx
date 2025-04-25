import { Redirect } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { useCompanyStore } from '../src/stores/CompanyStore';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { useEffect, useState } from 'react';
import { Text } from 'react-native-paper';
import { MessageSquareText } from 'lucide-react-native';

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
      <View style={styles.loadingContainer}>
        {/* ClientComm Logo */}
        <View style={styles.logoContainer}>
          <MessageSquareText color="#8F0B0B" size={60} />
          <Text style={styles.logoText}>
            Client<Text style={styles.commText}>Comm</Text>
          </Text>
        </View>
        
        <ActivityIndicator size="large" color="#8F0B0B" style={styles.loader} />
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

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  logoText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 12,
  },
  commText: {
    color: '#8F0B0B',
    fontWeight: 'bold',
  },
  loader: {
    marginTop: 20,
  }
});
