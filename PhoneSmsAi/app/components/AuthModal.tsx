import React, { useEffect, useState } from 'react';
import { 
  View, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  TouchableWithoutFeedback,
  Platform,
  Dimensions
} from 'react-native';
import { Button, Text, Divider, Portal, Provider } from 'react-native-paper';
import { useRouter, Link } from 'expo-router';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming,
  Easing,
  runOnJS
} from 'react-native-reanimated';
import { useAuth } from '../../contexts/AuthContext';
import { AntDesign, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';

const { height } = Dimensions.get('window');

interface AuthModalProps {
  visible: boolean;
  type: 'login' | 'signup';
  onClose: () => void;
  onToggleType: (type: 'login' | 'signup') => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ 
  visible, 
  type,
  onClose,
  onToggleType
}) => {
  const router = useRouter();
  const { signInWithOAuth } = useAuth();
  const [loading, setLoading] = useState(false);
  // Track whether the modal is currently mounted in the DOM
  const [mounted, setMounted] = useState(false);
  
  // Animation values
  const slideAnimation = useSharedValue(height);
  const contentOpacity = useSharedValue(0);
  const contentScale = useSharedValue(0.95);
  const overlayOpacity = useSharedValue(0);

  // Handle initial mounting and unmounting of modal
  useEffect(() => {
    if (visible && !mounted) {
      // When opening, first mount the component
      setMounted(true);
    }
    
    // No else clause - we'll handle unmounting after animations complete
  }, [visible]);

  // Handle animations when visibility or mounted state changes
  useEffect(() => {
    if (visible && mounted) {
      // Start opening animations once mounted
      overlayOpacity.value = withTiming(1, { 
        duration: 200,
        easing: Easing.out(Easing.cubic)
      });
      
      slideAnimation.value = withTiming(0, {
        duration: 300,
        easing: Easing.out(Easing.cubic)
      });
      
      contentOpacity.value = withTiming(1, { 
        duration: 250,
        easing: Easing.out(Easing.ease)
      });
      
      contentScale.value = withTiming(1, {
        duration: 300,
        easing: Easing.elastic(1.2)
      });
    } else if (!visible && mounted) {
      // Start closing animations
      contentOpacity.value = withTiming(0, { 
        duration: 150 
      });
      
      overlayOpacity.value = withTiming(0, { 
        duration: 200,
        easing: Easing.in(Easing.cubic)
      });
      
      slideAnimation.value = withTiming(height, {
        duration: 250,
        easing: Easing.in(Easing.cubic)
      }, () => {
        // Only unmount after animations complete
        // This ensures no animation interruption
        runOnJS(setMounted)(false);
      });
    }
  }, [visible, mounted]);

  // Handle animation when switching between login and signup
  useEffect(() => {
    if (mounted) {
      // Fade out
      contentOpacity.value = withTiming(0, { 
        duration: 100
      });
      
      contentScale.value = withTiming(0.95, {
        duration: 100
      });
      
      // Fade in with a slight delay
      setTimeout(() => {
        contentOpacity.value = withTiming(1, { 
          duration: 250
        });
        
        contentScale.value = withTiming(1, {
          duration: 300,
          easing: Easing.elastic(1.2)
        });
      }, 120);
    }
  }, [type]);

  // Animation styles
  const animatedStyles = useAnimatedStyle(() => ({
    transform: [{ translateY: slideAnimation.value }]
  }));

  const contentAnimatedStyles = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ scale: contentScale.value }]
  }));
  
  const overlayAnimatedStyles = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
    backgroundColor: 'rgba(0, 0, 0, 0.5)'
  }));

  const handleClose = () => {
    // Just update parent state, animations are handled by useEffect
    onClose();
  };

  // Handle Google sign-in 
  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      
      const result = await signInWithOAuth('google');
      
      if (result.error) {
        if (result.error.message.includes('provider is not enabled')) {
          throw new Error(
            'Google sign-in is not enabled. Please ask your administrator to enable Google authentication in the Supabase dashboard.'
          );
        }
        throw new Error(result.error.message);
      }
      
      if (!result.url) {
        throw new Error('No authentication URL returned');
      }
      
      // For mobile, we need to open the URL in a browser
      if (Platform.OS !== 'web') {
        const browserResult = await WebBrowser.openAuthSessionAsync(
          result.url, 
          'clientcomm://auth/callback'
        );
        
        if (browserResult.type === 'success') {
          // The user was redirected back to our app
          // Just wait for the auth state to update
          handleClose();
        } else if (browserResult.type === 'cancel') {
          console.log('Sign-in was cancelled');
        } else {
          console.log('Failed to complete sign-in process');
        }
      }
      // For web, the redirect happens automatically
    } catch (err: unknown) {
      console.error('Google sign-in error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle Facebook sign-in
  const handleFacebookSignIn = async () => {
    try {
      setLoading(true);
      
      const result = await signInWithOAuth('facebook');
      
      if (result.error) {
        throw new Error(result.error.message);
      }
      
      if (!result.url) {
        throw new Error('No authentication URL returned');
      }
      
      // For mobile, we need to open the URL in a browser
      if (Platform.OS !== 'web') {
        const browserResult = await WebBrowser.openAuthSessionAsync(
          result.url, 
          'clientcomm://auth/callback'
        );
        
        if (browserResult.type === 'success') {
          handleClose();
        }
      }
    } catch (err: unknown) {
      console.error('Facebook sign-in error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Modify the email auth handler with a smooth transition animation
  const handleEmailAuth = () => {
    // Close the modal first
    onClose();
    
    // Navigate after a short delay to allow close animation to start
    setTimeout(() => {
      if (type === 'login') {
        router.push('/login');
      } else {
        router.push('/register');
      }
    }, 100);
  };

  // Update the toggle handler to safely handle the animation
  const handleToggleType = () => {
    onToggleType(type === 'login' ? 'signup' : 'login');
  };

  const title = type === 'login' ? 'Log in to ClientComm' : 'Sign up for ClientComm';
  const subtitle = type === 'login' ? 'Welcome back' : 'Get your local phone number and free unlimited talk & text';
  const toggleMessage = type === 'login' ? 'Don\'t have an account?' : 'Already have an account?';
  const toggleAction = type === 'login' ? 'Sign Up' : 'Log In';

  // Don't render anything if not mounted
  if (!mounted) {
    return null;
  }
  
  return (
    <Portal>
      <Modal
        visible={true}
        transparent={true}
        animationType="none"
        onRequestClose={handleClose}
        statusBarTranslucent={true}
        hardwareAccelerated={true}
      >
        <TouchableWithoutFeedback onPress={handleClose}>
          <Animated.View 
            style={[styles.overlay, overlayAnimatedStyles]}
          >
            <TouchableWithoutFeedback>
              <Animated.View style={[styles.modalContainer, animatedStyles]}>
                <View style={styles.header}>
                  <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                    <AntDesign name="close" size={24} color="#333" />
                  </TouchableOpacity>
                  <Text style={styles.headerTitle}>{title}</Text>
                  <View style={styles.emptySpace} />
                </View>
                
                <Animated.View style={contentAnimatedStyles}>
                  <Text style={styles.subtitle}>{subtitle}</Text>
                  
                  <View style={styles.buttonContainer}>
                    <TouchableOpacity 
                      style={[
                        styles.providerButton,
                        loading && styles.providerButtonDisabled
                      ]}
                      onPress={handleGoogleSignIn}
                      disabled={loading}
                    >
                      <View style={styles.providerIconContainer}>
                        <AntDesign name="google" size={24} color="#4285F4" />
                      </View>
                      <Text style={styles.providerButtonText}>
                        {type === 'login' ? 'Continue with Google' : 'Sign Up with Google'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[
                        styles.providerButton,
                        loading && styles.providerButtonDisabled
                      ]}
                      onPress={handleFacebookSignIn}
                      disabled={loading}
                    >
                      <View style={styles.providerIconContainer}>
                        <AntDesign name="facebook-square" size={24} color="#3b5998" />
                      </View>
                      <Text style={styles.providerButtonText}>
                        {type === 'login' ? 'Continue with Facebook' : 'Sign Up with Facebook'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[
                        styles.providerButton,
                        loading && styles.providerButtonDisabled
                      ]}
                      onPress={handleEmailAuth}
                      disabled={loading}
                    >
                      <View style={styles.providerIconContainer}>
                        <MaterialCommunityIcons name="email-outline" size={24} color="#555" />
                      </View>
                      <Text style={styles.providerButtonText}>
                        {type === 'login' ? 'Log In with Email' : 'Sign Up with Email'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.dividerContainer}>
                    <Divider style={styles.divider} />
                    <Text style={styles.toggleAccountText}>{toggleMessage}</Text>
                    <TouchableOpacity onPress={handleToggleType}>
                      <Text style={styles.toggleLink}>{toggleAction}</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.termsText}>
                    By signing up or continuing, you acknowledge and agree to the{' '}
                    <Text style={styles.termsLink}>Terms of Use</Text>, <Text style={styles.termsLink}>911 Disclosures</Text>{' '}
                    and <Text style={styles.termsLink}>Privacy Policy</Text>.
                  </Text>
                </Animated.View>
              </Animated.View>
            </TouchableWithoutFeedback>
          </Animated.View>
        </TouchableWithoutFeedback>
      </Modal>
    </Portal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  modalContainer: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingTop: 15,
    paddingBottom: 40,
    minHeight: 400,
    zIndex: 1001,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    transformOrigin: 'bottom',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  closeButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  emptySpace: {
    width: 30,
  },
  subtitle: {
    fontSize: 16,
    color: '#555',
    marginBottom: 30,
    textAlign: 'center',
  },
  buttonContainer: {
    marginBottom: 30,
  },
  providerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 30,
    padding: 14,
    marginBottom: 15,
  },
  providerButtonDisabled: {
    opacity: 0.6,
  },
  providerIconContainer: {
    marginRight: 15,
    width: 24,
    alignItems: 'center',
  },
  providerButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  divider: {
    width: 10,
    backgroundColor: '#ddd',
  },
  toggleAccountText: {
    fontSize: 14,
    color: '#666',
    marginHorizontal: 5,
  },
  toggleLink: {
    fontSize: 14,
    color: '#4285F4',
    fontWeight: '600',
  },
  termsText: {
    fontSize: 12,
    color: '#777',
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    color: '#4285F4',
  },
});

export default AuthModal; 