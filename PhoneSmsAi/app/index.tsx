import { Redirect, router } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { useEffect, useState, useRef } from 'react';
import { Text } from 'react-native-paper';
import { MessageSquareText } from 'lucide-react-native';

export default function Index() {
  const { user, loading: authLoading } = useAuth();

  // Show loading indicator until auth is ready
  if (authLoading) {
    return (
      <View style={styles.loadingContainer}>
        {/* ClientComm Logo */}
        <View style={styles.logoContainer}>
          <MessageSquareText color="#8F0B0B" size={60} />
          <Text style={styles.logoText}>
            Client<Text style={styles.commText}>Comm</Text>
          </Text>
        </View>
      </View>
    );
  }

  // If no user, go to auth
  if (!user) {
    return <Redirect href="/(auth)" />;
  }

  // If user is logged in, go to app
  // Our navigation guards in the layouts will handle checking for company
  return <Redirect href="/(app)" />;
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
