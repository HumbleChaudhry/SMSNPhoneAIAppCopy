import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Image,
  Dimensions,
  BackHandler,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import {
  TextInput,
  Button,
  Text,
  Surface,
  Divider,
  ActivityIndicator,
} from 'react-native-paper';
import { Link, useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import {
  MessageSquareText,
  ChevronLeft,
  Fingerprint,
  Key,
} from 'lucide-react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

WebBrowser.maybeCompleteAuthSession();

// Get screen dimensions for animations
const { width, height } = Dimensions.get('window');

// Secure storage keys
const EMAIL_STORE_KEY = 'clientcomm.email';
const BIOMETRIC_ENABLED_KEY = 'clientcomm.biometric.enabled';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, signInWithOAuth } = useAuth();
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

  // Animation values
  const slideAnimation = useSharedValue(width); // Start off-screen

  // Slide in on component mount
  useEffect(() => {
    slideAnimation.value = withTiming(0, {
      duration: 350,
      easing: Easing.out(Easing.cubic),
    });
  }, []);

  // Handle hardware back button to exit app
  useEffect(() => {
    const backAction = () => {
      // Force exit the app when back is pressed
      BackHandler.exitApp();
      return true; // Prevent default behavior
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => backHandler.remove();
  }, []);

  const handleGoBack = () => {
    // Navigate to the onboarding page
    slideAnimation.value = withTiming(
      width,
      {
        duration: 300,
        easing: Easing.in(Easing.cubic),
      },
      () => {
        runOnJS(router.push)('/(auth)');
      }
    );
  };

  const animatedStyles = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: slideAnimation.value }],
    };
  });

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

  // Handle Google sign-in optimized for mobile
  const handleGoogleSignIn = async () => {
    try {
      setGoogleLoading(true);
      setError(null);

      const result = await signInWithOAuth('google');

      if (result.error) {
        if (result.error.message.includes('provider is not enabled')) {
          throw new Error(
            'Google sign-in is not enabled. Please contact support to enable Google authentication.'
          );
        }
        throw new Error(result.error.message);
      }

      if (!result.url) {
        throw new Error('No authentication URL returned');
      }

      // Open authentication URL in browser
      const browserResult = await WebBrowser.openAuthSessionAsync(
        result.url,
        'clientcomm://auth/callback'
      );

      if (browserResult.type === 'success') {
        // Success case is handled by auth callback
        console.log('Google sign-in completed successfully');
      } else if (browserResult.type === 'cancel') {
        setError('Sign-in was cancelled');
      } else {
        setError('Failed to complete sign-in process');
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Failed to sign in with Google';
      console.error('Google sign-in error:', errorMessage);
      setError(errorMessage);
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
        const savedPassword = await SecureStore.getItemAsync(
          `${EMAIL_STORE_KEY}.password`
        );

        if (savedEmail && savedPassword) {
          setEmail(savedEmail);
          await handleSignIn(savedEmail, savedPassword);
        } else {
          setError(
            'Could not retrieve saved credentials. Please log in manually.'
          );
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

    // Normalize email to ensure consistency
    const normalizedEmail = userEmail.trim().toLowerCase();
    
    setLoading(true);
    try {
      console.log('Signing in with email:', normalizedEmail);
      const result = await signIn(normalizedEmail, userPassword);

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
          await SecureStore.setItemAsync(EMAIL_STORE_KEY, normalizedEmail);
          await SecureStore.setItemAsync(
            `${EMAIL_STORE_KEY}.password`,
            userPassword
          );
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

    // Normalize email for password reset
    const normalizedEmail = email.trim().toLowerCase();

    setLoading(true);
    try {
      // Send password reset email with no redirectTo
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        normalizedEmail
      );

      if (resetError) {
        setError(resetError.message);
      } else {
        setError('Password reset link sent to your email. When you click the link, copy the new password you set and return to this app to login.');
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

  const handleDismissKeyboard = () => {
    Keyboard.dismiss();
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
            <TouchableOpacity
              onPress={() => setTwoFactorRequired(false)}
              style={styles.backButton}
            >
              <ChevronLeft size={24} color="#000" />
            </TouchableOpacity>

            <Text style={styles.headerTitle}>Two-Factor Authentication</Text>

            <View style={{ width: 40 }}>
              <Text style={{ opacity: 0 }}>Spacer</Text>
            </View>
          </View>

          {error && <Text style={styles.error}>{error}</Text>}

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
    <Animated.View style={[styles.container, animatedStyles]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}>
        <TouchableWithoutFeedback onPress={handleDismissKeyboard}>
          <ScrollView
            contentContainerStyle={styles.contentContainer}
            keyboardShouldPersistTaps="handled">
            <View style={styles.logoContainer}>
              <MessageSquareText size={28} color="#333" />
              <Text style={styles.logoText}>
                Client<Text style={styles.commText}>Comm</Text>
              </Text>
            </View>

            <View style={styles.headerContainer}>
              <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
                <ChevronLeft color="#333" size={24} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Log in to ClientComm</Text>
              <View style={{ width: 32 }}>
                <Text style={{ opacity: 0 }}>Balance</Text>
              </View>
            </View>

            <View style={styles.formContainer}>
              {error && <Text style={styles.error}>{error}</Text>}

              {twoFactorRequired ? (
                <>
                  <Text style={styles.twoFactorText}>
                    Please enter the verification code sent to your phone.
                  </Text>
                  <TextInput
                    label="Verification Code"
                    value={twoFactorCode}
                    onChangeText={setTwoFactorCode}
                    style={styles.input}
                    keyboardType="number-pad"
                    maxLength={6}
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
                </>
              ) : (
                <>
                  <TextInput
                    label="Email"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={styles.input}
                  />
                  <TextInput
                    label="Password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    style={styles.input}
                  />

                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      onPress={handleForgotPassword}
                      style={styles.forgotButton}
                    >
                      <Text style={{ color: '#8F0B0B' }}>Forgot password?</Text>
                    </TouchableOpacity>

                    {biometricsAvailable && (
                      <TouchableOpacity
                        onPress={toggleBiometrics}
                        style={styles.biometricsButton}
                      >
                        <View
                          style={{ flexDirection: 'row', alignItems: 'center' }}
                        >
                          <Text style={{ color: '#8F0B0B', marginRight: 4 }}>
                            {biometricsEnabled ? 'Disable' : 'Enable'} biometrics
                          </Text>
                          <Fingerprint color="#8F0B0B" size={20} />
                        </View>
                      </TouchableOpacity>
                    )}
                  </View>

                  <Button
                    mode="contained"
                    onPress={() => handleSignIn()}
                    loading={loading}
                    disabled={loading || googleLoading}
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
                      <Text style={styles.biometricLoginText}>
                        Sign in with biometrics
                      </Text>
                    </TouchableOpacity>
                  )}
                </>
              )}
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  contentContainer: {
    flexGrow: 1,
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
  },
  formContainer: {
    width: '100%',
    paddingHorizontal: 10,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 30,
    width: '100%',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  backButton: {
    padding: 8,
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
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    flexDirection: 'row',
    alignSelf: 'center',
    marginTop: Platform.OS === 'ios' ? 20 : 0,
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 8,
  },
  commText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#8F0B0B',
  },
});
