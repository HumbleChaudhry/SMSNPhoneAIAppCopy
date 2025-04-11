import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Platform, Image } from 'react-native';
import { TextInput, Button, Text, Surface, Divider, ActivityIndicator } from 'react-native-paper';
import { Link, useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { MessageSquareText, ChevronLeft, Fingerprint, Key } from 'lucide-react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';

WebBrowser.maybeCompleteAuthSession();

// Secure storage keys
const EMAIL_STORE_KEY = 'clientcomm.email';
const BIOMETRIC_ENABLED_KEY = 'clientcomm.biometric.enabled';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const [biometricsEnabled, setBiometricsEnabled] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [twoFactorSession, setTwoFactorSession] = useState<any>(null);
  
  // Check if biometrics are available and if the user previously enabled them
  useEffect(() => {
    const checkBiometrics = async () => {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      
      if (compatible && enrolled) {
        setBiometricsAvailable(true);
        // Check if user previously enabled biometrics
        const enabled = await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY);
        setBiometricsEnabled(enabled === 'true');
        
        // If enabled, attempt to load saved email
        if (enabled === 'true') {
          const savedEmail = await SecureStore.getItemAsync(EMAIL_STORE_KEY);
          if (savedEmail) {
            setEmail(savedEmail);
          }
        }
      }
    };
    
    checkBiometrics();
  }, []);

  // Handle Google sign-in 
  const handleGoogleSignIn = async () => {
    try {
      setGoogleLoading(true);
      setError(null);
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: Platform.OS === 'web' 
            ? window.location.origin 
            : 'smsai://auth/callback',
          skipBrowserRedirect: true
        }
      });
      
      if (error) {
        throw error;
      }
      
      // For web, the redirect will happen automatically
      // For mobile, we need to open the URL
      if (data?.url && Platform.OS !== 'web') {
        await WebBrowser.openAuthSessionAsync(data.url, 'smsai://auth/callback');
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred during Google sign-in');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  // Handle biometric authentication
  const handleBiometricAuth = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to login',
        fallbackLabel: 'Use password instead',
      });
      
      if (result.success) {
        // Get stored credentials and sign in
        const savedEmail = await SecureStore.getItemAsync(EMAIL_STORE_KEY);
        const savedPassword = await SecureStore.getItemAsync(`${EMAIL_STORE_KEY}.password`);
        
        if (savedEmail && savedPassword) {
          setEmail(savedEmail);
          await handleSignIn(savedEmail, savedPassword);
        } else {
          setError('Could not retrieve saved credentials. Please log in manually.');
        }
      }
    } catch (err) {
      console.error('Biometric auth error:', err);
      setError('Biometric authentication failed');
    }
  };

  // Handle text-based login
  const handleSignIn = async (userEmail = email, userPassword = password) => {
    setError(null);
    
    // Validation
    if (!userEmail.trim() || !userPassword.trim()) {
      setError('Please fill in all fields');
      return;
    }

    if (!userEmail.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      const result = await signIn(userEmail, userPassword);
      
      if (result?.error) {
        switch (result.error.message) {
          case 'Invalid login credentials':
            setError('Invalid email or password');
            break;
          case 'Email not confirmed':
            setError('Please verify your email address');
            break;
          case 'Two-factor authentication required':
            // Store the session for later use
            setTwoFactorRequired(true);
            setTwoFactorSession(result.session);
            setError(null);
            break;
          default:
            setError(result.error.message);
        }
      } else if (result?.user) {
        // Save credentials if user opts to use biometrics
        if (biometricsEnabled) {
          await SecureStore.setItemAsync(EMAIL_STORE_KEY, userEmail);
          await SecureStore.setItemAsync(`${EMAIL_STORE_KEY}.password`, userPassword);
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

  // Handle 2FA verification
  const handleTwoFactorVerification = async () => {
    if (!twoFactorCode || twoFactorCode.length !== 6) {
      setError('Please enter a valid 6-digit code');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: twoFactorSession?.user?.phone,
        token: twoFactorCode,
        type: 'sms',
      });

      if (error) {
        setError(error.message);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to verify two-factor code');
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

    setLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: 'clientcomm://reset-password',
      });
      
      if (resetError) {
        setError(resetError.message);
      } else {
        setError('Password reset link sent to your email');
      }
    } catch (error) {
      setError('Failed to send reset password email');
    } finally {
      setLoading(false);
    }
  };

  // Toggle biometric login
  const toggleBiometrics = async () => {
    if (biometricsEnabled) {
      // Disable biometrics
      await SecureStore.deleteItemAsync(BIOMETRIC_ENABLED_KEY);
      await SecureStore.deleteItemAsync(`${EMAIL_STORE_KEY}.password`);
      setBiometricsEnabled(false);
    } else {
      // Enable biometrics
      await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, 'true');
      setBiometricsEnabled(true);
      
      // Only save email for now - password will be saved after successful login
      if (email) {
        await SecureStore.setItemAsync(EMAIL_STORE_KEY, email);
      }
    }
  };

  // Render two-factor authentication form
  if (twoFactorRequired) {
    return (
      <ScrollView 
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >
        <Surface style={styles.card}>
          <View style={styles.headerContainer}>
            <TouchableOpacity onPress={() => setTwoFactorRequired(false)} style={styles.backButton}>
              <ChevronLeft size={24} color="#000" />
            </TouchableOpacity>
            
            <Text style={styles.headerTitle}>Two-Factor Authentication</Text>
            
            <View style={{ width: 40 }}><Text style={{opacity: 0}}>Spacer</Text></View>
          </View>

          {error && (
            <Text style={styles.error}>{error}</Text>
          )}

          <Text style={styles.twoFactorText}>
            Enter the 6-digit code sent to your phone
          </Text>

          <TextInput
            value={twoFactorCode}
            onChangeText={setTwoFactorCode}
            keyboardType="number-pad"
            maxLength={6}
            autoComplete="sms-otp" // Enable SMS autofill on supported devices
            style={styles.input}
            mode="outlined"
            outlineColor="#8F0B0B20"
            activeOutlineColor="#8F0B0B"
          />

          <Button
            mode="contained"
            onPress={handleTwoFactorVerification}
            loading={loading}
            disabled={loading}
            style={styles.loginButton}
            buttonColor="#8F0B0B"
            labelStyle={styles.buttonLabel}
          >
            Verify
          </Button>
        </Surface>
      </ScrollView>
    );
  }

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

        {error && (
          <Text style={styles.error}>
            {error}
          </Text>
        )}

        <Text style={styles.inputLabel}>Email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email" // Enable autofill
          style={styles.input}
          mode="outlined"
          outlineColor="#8F0B0B20"
          activeOutlineColor="#8F0B0B"
        />

        <Text style={styles.inputLabel}>Password</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="password" // Enable password autofill
          style={styles.input}
          mode="outlined"
          outlineColor="#8F0B0B20"
          activeOutlineColor="#8F0B0B"
        />

        <View style={styles.actionsRow}>
          <Button
            mode="text"
            onPress={handleForgotPassword}
            style={styles.forgotButton}
            textColor="#8F0B0B"
          >
            Forgot password?
          </Button>

          {biometricsAvailable && (
            <Button
              mode="text"
              onPress={toggleBiometrics}
              style={styles.biometricsButton}
              textColor="#8F0B0B"
              icon={() => <Fingerprint color="#8F0B0B" size={20} />}
            >
              {biometricsEnabled ? 'Disable biometrics' : 'Enable biometrics'}
            </Button>
          )}
        </View>

        <Button
          mode="contained"
          onPress={() => handleSignIn()}
          loading={loading}
          disabled={loading}
          style={styles.loginButton}
          buttonColor="#8F0B0B"
          labelStyle={styles.buttonLabel}
        >
          Log in
        </Button>

        {biometricsAvailable && biometricsEnabled && (
          <TouchableOpacity 
            style={styles.biometricLoginButton}
            onPress={handleBiometricAuth}
            disabled={loading}
          >
            <Fingerprint color="#8F0B0B" size={24} />
            <Text style={styles.biometricLoginText}>Sign in with biometrics</Text>
          </TouchableOpacity>
        )}

        <View style={styles.dividerContainer}>
          <Divider style={styles.divider} />
          <Text style={styles.dividerText}>OR</Text>
          <Divider style={styles.divider} />
        </View>

        <Button
          mode="outlined"
          onPress={() => {
            setGoogleLoading(true);
            handleGoogleSignIn();
          }}
          loading={googleLoading}
          disabled={loading || googleLoading}
          style={styles.googleButton}
          icon="google"
          textColor="#333"
        >
          Sign in with Google
        </Button>

        <View style={styles.signupContainer}>
          <Text style={styles.signupText}>Don't have an account?</Text>
          <Link href="/register" asChild>
            <Button
              mode="text"
              textColor="#8F0B0B"
              style={styles.signupButton}
            >
              Sign up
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
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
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
  inputLabel: {
    fontSize: 16,
    marginBottom: 8,
    color: '#333',
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  loginButton: {
    marginTop: 8,
    paddingVertical: 6,
    borderRadius: 6,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    paddingVertical: 2,
  },
  forgotButton: {
    alignSelf: 'flex-start',
  },
  biometricsButton: {
    alignSelf: 'flex-end',
  },
  biometricLoginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    padding: 12,
    backgroundColor: 'rgba(143, 11, 11, 0.1)',
    borderRadius: 6,
  },
  biometricLoginText: {
    color: '#8F0B0B',
    marginLeft: 8,
    fontWeight: '600',
  },
  error: {
    color: '#8F0B0B',
    marginBottom: 16,
    textAlign: 'center',
  },
  signupContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  signupText: {
    color: '#666',
  },
  signupButton: {
    marginLeft: -8,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#ddd',
  },
  dividerText: {
    marginHorizontal: 10,
    color: '#666',
    fontSize: 14,
  },
  googleButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  twoFactorText: {
    fontSize: 16,
    marginBottom: 20,
    color: '#333',
    textAlign: 'center',
  },
});
