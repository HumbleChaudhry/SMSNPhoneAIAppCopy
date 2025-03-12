import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { TextInput, Button, Text, Surface } from 'react-native-paper';
import { Link, useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async () => {
    setError(null);
    
    // Validation
    if (!email.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }

    if (!email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      const result = await signIn(email, password);
      if (result?.error) {
        switch (result.error.message) {
          case 'Invalid login credentials':
            setError('Invalid email or password');
            break;
          case 'Email not confirmed':
            setError('Please verify your email address');
            break;
          default:
            setError(result.error.message);
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: 'yourapp://reset-password',
      });
      
      if (resetError) {
        setError(resetError.message);
      } else {
        setError('Password reset link sent to your email');
      }
    } catch (error) {
      setError('Failed to send reset password email');
    }
  };

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      <Surface style={styles.card}>
        <Text variant="displaySmall" style={styles.title}>
          PhoneSMS<Text style={styles.aiText}>AI</Text>!
        </Text>

        {error && (
          <Text style={styles.error}>
            {error}
          </Text>
        )}

        <TextInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
          mode="outlined"
        />

        <TextInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={styles.input}
          mode="outlined"
        />

        <Button
          mode="contained"
          onPress={handleSubmit}
          loading={loading}
          disabled={loading}
          style={[styles.button, { backgroundColor: '#8F0B0B' }]}
        >
          Sign In
        </Button>

        <Button
          mode="text"
          onPress={handleForgotPassword}
          style={styles.forgotButton}
          textColor="#8F0B0B"
        >
          Forgot Password?
        </Button>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <Link href="/register" asChild>
            <Button
              mode="text"
              textColor="#8F0B0B"
              style={styles.linkButton}
            >
              Sign Up
            </Button>
          </Link>
        </View>
      </Surface>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  contentContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f8f8f8',
    borderWidth: 1,
    borderColor: '#8F0B0B20',
    elevation: 2,
    shadowColor: '#8F0B0B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  title: {
    marginBottom: 24,
    textAlign: 'center',
    color: '#000',
    fontFamily: 'System',
    fontWeight: 'bold',
  },
  aiText: {
    color: '#8F0B0B',
    fontStyle: 'italic',
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
    borderColor: '#8F0B0B20',
  },
  button: {
    marginTop: 8,
    paddingVertical: 6,
  },
  forgotButton: {
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  footerText: {
    color: '#666',
  },
  linkButton: {
    marginLeft: -8,
  },
  error: {
    color: '#8F0B0B',
    marginBottom: 16,
    textAlign: 'center',
  },
});
