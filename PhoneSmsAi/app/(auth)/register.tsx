import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Dimensions,
  BackHandler,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { TextInput, Button, Text, Surface, Divider } from 'react-native-paper';
import { Link, useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { MessageSquareText, ChevronLeft } from 'lucide-react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '../../lib/supabase';

WebBrowser.maybeCompleteAuthSession();

// Get screen dimensions for animations
const { width, height } = Dimensions.get('window');

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp, signInWithOAuth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    phone: '',
  });

  // Animation values
  const slideAnimation = useSharedValue(width); // Start off-screen

  // Slide in on component mount
  useEffect(() => {
    slideAnimation.value = withTiming(0, {
      duration: 350,
      easing: Easing.out(Easing.cubic),
    });
  }, []);

  // Handle hardware back button to navigate to onboarding
  useEffect(() => {
    const backAction = () => {
      handleGoBack();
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

  const handleRegister = async () => {
    try {
      setLoading(true);

      if (!validateForm()) {
        setLoading(false);
        return;
      }

      // Store the email in a variable to ensure consistency
      const userEmail = formData.email.trim().toLowerCase();

      // Create new account with email and password directly
      const { data, error } = await supabase.auth.signUp({
        email: userEmail,
        password: formData.password,
        options: {
          data: {
            first_name: formData.firstName,
            last_name: formData.lastName,
            phone: formData.phone || undefined,
            preferred_name: formData.name || undefined,
          }
        }
      });

      if (error) throw error;

      // Check if this user was invited to a company
      const { data: invitations, error: invitationError } = await supabase
        .from('company_invitations')
        .select('company_id, role')
        .eq('email', userEmail)
        .eq('status', 'pending')
        .limit(1);

      if (invitationError) {
        console.warn('Error checking for invitations:', invitationError);
      }

      // Log the email being used for confirmation
      console.log('Registration successful. Confirmation email sent to:', userEmail);

      if (invitations && invitations.length > 0) {
        // If user was invited, route them to the company selection screen
        setLoading(false);
        router.replace('/company-select');
      } else {
        // Show confirmation message with the actual email used for signup
        setLoading(false);
        router.replace({
          pathname: '/confirmation',
          params: { email: userEmail }
        });
      }

    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred');
      }
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    setError(null);

    // Validation
    if (
      !formData.email.trim() ||
      !formData.password.trim() ||
      !formData.confirmPassword.trim()
    ) {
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

    handleRegister();
  };

  const handleDismissKeyboard = () => {
    Keyboard.dismiss();
  };

  const validateForm = () => {
    // Validation logic
    if (!formData.email.trim()) {
      setError('Email is required');
      return false;
    }

    if (!formData.email.includes('@')) {
      setError('Please enter a valid email address');
      return false;
    }

    if (!formData.password.trim()) {
      setError('Password is required');
      return false;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters');
      return false;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return false;
    }

    // Additional validations can be added here

    return true;
  };

  return (
    <Animated.View style={[styles.container, animatedStyles]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >
        <TouchableWithoutFeedback onPress={handleDismissKeyboard}>
          <ScrollView
            contentContainerStyle={styles.contentContainer}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.logoContainer}>
              <MessageSquareText size={48} color="#8F0B0B" />
              <Text style={styles.logoText}>
                Client<Text style={styles.commText}>Comm</Text>
              </Text>
            </View>

            <View style={styles.headerContainer}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={handleGoBack}
              >
                <ChevronLeft color="#333" size={24} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Sign up for ClientComm</Text>
              <View style={{ width: 32 }}>
                <Text style={{ opacity: 0 }}>Balance</Text>
              </View>
            </View>

            <View style={styles.formContainer}>
              {error && <Text style={styles.error}>{error}</Text>}

              <TextInput
                label="Preferred name (optional)"
                value={formData.name}
                onChangeText={(text) =>
                  setFormData({ ...formData, name: text })
                }
                autoCapitalize="words"
                style={styles.input}
              />

              <TextInput
                label="Email"
                value={formData.email}
                onChangeText={(text) =>
                  setFormData({ ...formData, email: text })
                }
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
              />

              <TextInput
                label="Password"
                value={formData.password}
                onChangeText={(text) =>
                  setFormData({ ...formData, password: text })
                }
                secureTextEntry
                style={styles.input}
              />

              <TextInput
                label="Confirm Password"
                value={formData.confirmPassword}
                onChangeText={(text) =>
                  setFormData({ ...formData, confirmPassword: text })
                }
                secureTextEntry
                style={styles.input}
              />

              <View style={styles.termsContainer}>
                <Text style={styles.termsText}>
                  By signing up, you agree to ClientComm's{' '}
                  <Text style={styles.termsLink}>Terms of Use</Text> and{' '}
                  <Text style={styles.termsLink}>Privacy Policy</Text>. By
                  providing your email, you consent to receive communications
                  from ClientComm. You can opt-out anytime.
                </Text>
              </View>

              <Button
                mode="contained"
                onPress={handleSubmit}
                loading={loading}
                disabled={loading || googleLoading}
                style={styles.signUpButton}
                buttonColor="#8F0B0B"
                labelStyle={styles.buttonLabel}
              >
                Sign up
              </Button>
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
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  error: {
    color: '#8F0B0B',
    marginBottom: 16,
    textAlign: 'center',
  },
  termsContainer: {
    marginBottom: 20,
  },
  termsText: {
    fontSize: 12,
    color: '#666',
    lineHeight: 18,
  },
  termsLink: {
    color: '#8F0B0B',
    fontWeight: '600',
  },
  signUpButton: {
    marginBottom: 16,
    paddingVertical: 6,
    borderRadius: 6,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    paddingVertical: 2,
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
