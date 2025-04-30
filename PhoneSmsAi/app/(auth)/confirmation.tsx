import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function ConfirmationScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const [displayEmail, setDisplayEmail] = useState<string>('');

  useEffect(() => {
    // Extract email from params and ensure it's a string
    const emailParam = params.email;
    
    // Improved handling of the email parameter
    let email = '';
    if (typeof emailParam === 'string') {
      email = emailParam;
    } else if (Array.isArray(emailParam) && emailParam.length > 0) {
      email = emailParam[0];
    }
    
    // Set the email for display
    setDisplayEmail(email);
    
    console.log('Confirmation page displayed for email:', email);
  }, [params]);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <MaterialCommunityIcons name="email-check" size={64} color="#8F0B0B" />
        
        <Text style={styles.title}>Check your email</Text>
        
        <Text style={styles.description}>
          We've sent a confirmation email to:
        </Text>
        
        <Text style={styles.email}>{displayEmail}</Text>
        
        <Text style={styles.instructions}>
          Click the link in the email to verify your account. If you don't see the email, check your spam folder.
        </Text>

        <Button
          mode="contained"
          style={styles.button}
          onPress={() => router.replace('/login')}
        >
          Return to Login
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
  },
  description: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 10,
  },
  email: {
    fontSize: 18,
    fontWeight: '500',
    color: '#8F0B0B',
    marginBottom: 20,
  },
  instructions: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  button: {
    marginTop: 20,
    backgroundColor: '#8F0B0B',
  },
}); 