import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { TextInput, Button, Text, Surface } from 'react-native-paper';
import { Link, useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { MessageSquareText, ChevronLeft } from 'lucide-react-native';

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const handleSubmit = async () => {
    setError(null);
    
    // Validation
    if (!formData.email.trim() || !formData.password.trim() || !formData.confirmPassword.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    if (!formData.email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const { error: signUpError } = await signUp(formData.email, formData.password);
      if (signUpError) {
        switch (signUpError.message) {
          case 'User already registered':
            setError('This email is already registered');
            break;
          default:
            setError(signUpError.message);
        }
      } else {
        setError('Please check your email to verify your account');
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

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      <Surface style={styles.card}>
        <View style={styles.headerContainer}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ChevronLeft size={24} color="#000" />
          </TouchableOpacity>
          
          <View style={styles.logoContainer}>
            <MessageSquareText size={32} color="#8F0B0B" />
            <Text style={styles.logoText}>
              Client<Text style={styles.commText}>Comm</Text>
            </Text>
          </View>
          
          <View style={{ width: 40 }}><Text style={{opacity: 0}}>Spacer</Text></View>
        </View>

        <Text style={styles.title}>Sign up</Text>

        {error && (
          <Text style={styles.error}>
            {error}
          </Text>
        )}
        
        <Text style={styles.inputLabel}>Preferred name (optional)</Text>
        <TextInput
          value={formData.name}
          onChangeText={(text) => setFormData({ ...formData, name: text })}
          autoCapitalize="words"
          style={styles.input}
          mode="outlined"
          outlineColor="#8F0B0B20"
          activeOutlineColor="#8F0B0B"
        />

        <Text style={styles.inputLabel}>Email</Text>
        <TextInput
          value={formData.email}
          onChangeText={(text) => setFormData({ ...formData, email: text })}
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
          mode="outlined"
          outlineColor="#8F0B0B20"
          activeOutlineColor="#8F0B0B"
        />

        <Text style={styles.inputLabel}>Password</Text>
        <TextInput
          value={formData.password}
          onChangeText={(text) => setFormData({ ...formData, password: text })}
          secureTextEntry
          style={styles.input}
          mode="outlined"
          outlineColor="#8F0B0B20"
          activeOutlineColor="#8F0B0B"
        />

        <Text style={styles.inputLabel}>Confirm Password</Text>
        <TextInput
          value={formData.confirmPassword}
          onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
          secureTextEntry
          style={styles.input}
          mode="outlined"
          outlineColor="#8F0B0B20"
          activeOutlineColor="#8F0B0B"
        />

        <View style={styles.termsContainer}>
          <Text style={styles.termsText}>
            By signing up, you agree to ClientComm's{' '}
            <Text style={styles.termsLink}>Terms of Use</Text>
            {' '}and{' '}
            <Text style={styles.termsLink}>Privacy Policy</Text>. 
            By providing your email, you consent to receive communications from ClientComm. 
            You can opt-out anytime.
          </Text>
        </View>

        <Button
          mode="contained"
          onPress={handleSubmit}
          loading={loading}
          disabled={loading}
          style={styles.signUpButton}
          buttonColor="#8F0B0B"
          labelStyle={styles.buttonLabel}
        >
          Sign up
        </Button>

        <View style={styles.loginContainer}>
          <Text style={styles.loginText}>Already have an account?</Text>
          <Link href="/login" asChild>
            <Button
              mode="text"
              textColor="#8F0B0B"
              style={styles.loginButton}
            >
              Log in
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
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
  },
  card: {
    padding: 20,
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
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backButton: {
    padding: 8,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000',
    marginLeft: 8,
  },
  commText: {
    color: '#8F0B0B',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 16,
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: 16,
    marginBottom: 8,
    color: '#333',
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  termsContainer: {
    marginBottom: 16,
  },
  termsText: {
    color: '#666',
    fontSize: 14,
    lineHeight: 20,
  },
  termsLink: {
    color: '#8F0B0B',
    textDecorationLine: 'underline',
  },
  signUpButton: {
    marginTop: 8,
    paddingVertical: 6,
    borderRadius: 6,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    paddingVertical: 2,
  },
  error: {
    color: '#8F0B0B',
    marginBottom: 16,
    textAlign: 'center',
  },
  loginContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  loginText: {
    color: '#666',
  },
  loginButton: {
    marginLeft: -8,
  }
});
