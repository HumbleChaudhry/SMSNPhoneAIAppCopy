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
  const [ready, setReady] = useState(false);
  const slideAnimation = useSharedValue(height);
  const contentOpacity = useSharedValue(0);
  const contentScale = useSharedValue(0.95);
  const overlayOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setReady(true);
      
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
    } else {
      contentOpacity.value = withTiming(0, { duration: 100 });
      slideAnimation.value = withTiming(height, {
        duration: 300,
        easing: Easing.in(Easing.cubic)
      });
      overlayOpacity.value = withTiming(0, { 
        duration: 300,
        easing: Easing.in(Easing.cubic)
      });
      
      setTimeout(() => {
        setReady(false);
      }, 300);
    }
  }, [visible]);

  useEffect(() => {
    if (visible) {
      contentOpacity.value = 0;
      contentScale.value = 0.95;
      
      setTimeout(() => {
        contentOpacity.value = withTiming(1, { 
          duration: 250,
          easing: Easing.out(Easing.ease) 
        });
        contentScale.value = withTiming(1, {
          duration: 300,
          easing: Easing.elastic(1.2)
        });
      }, 50);
    }
  }, [type]);

  // Animation styles
  const animatedStyles = useAnimatedStyle(() => {
    return {
      transform: [
        { translateY: slideAnimation.value }
      ],
      opacity: slideAnimation.value === height ? 0 : 1, // Hide completely when fully dismissed
    };
  });

  const contentAnimatedStyles = useAnimatedStyle(() => {
    return {
      opacity: contentOpacity.value,
      transform: [{ scale: contentScale.value }]
    };
  });
  
  const overlayAnimatedStyles = useAnimatedStyle(() => {
    return {
      opacity: overlayOpacity.value,
      backgroundColor: 'rgba(0, 0, 0, 0.5)'
    };
  });

  const handleClose = () => {
    // Sequence the animations properly for closing
    
    // First immediately start fading out content and background
    contentOpacity.value = withTiming(0, { duration: 100 });
    overlayOpacity.value = withTiming(0, { duration: 200 });
    
    // Then slide away the modal quickly
    slideAnimation.value = withTiming(
      height, 
      { 
        duration: 200, // Faster animation
        easing: Easing.out(Easing.cubic) // Use out easing for smoother motion
      }
    );
    
    // Call the onClose callback to update parent state
    // Do this on a slight delay to ensure animations are in progress
    setTimeout(() => {
      onClose();
    }, 50);
    
    // Reset ready state to hide the modal completely
    setTimeout(() => {
      setReady(false);
    }, 200); // Same as animation duration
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
  const handleEmailAuth = async () => {
    // First slide the modal down with a smooth animation
    slideAnimation.value = withTiming(height, {
      duration: 300,
      easing: Easing.in(Easing.cubic)
    });
    
    // After the animation is complete, navigate to the appropriate screen
    setTimeout(() => {
      onClose(); // Close the modal
      
      // Navigation delay for smoother transition
      setTimeout(() => {
        if (type === 'login') {
          router.push('/login');
        } else {
          router.push('/register');
        }
      }, 50);
    }, 250);
  };

  // Update the toggle handler to safely handle the animation
  const handleToggleType = () => {
    // Directly toggle the type without relying on animation callbacks
    // which can sometimes cause issues in React Native
    contentOpacity.value = 0;
    contentScale.value = 0.95;
    
    // Use a simpler timeout approach instead of animation completion callbacks
    setTimeout(() => {
      onToggleType(type === 'login' ? 'signup' : 'login');
      
      // After a short delay, animate back in
      setTimeout(() => {
        contentOpacity.value = withTiming(1, { 
          duration: 250,
          easing: Easing.out(Easing.ease) 
        });
        contentScale.value = withTiming(1, {
          duration: 300,
          easing: Easing.elastic(1.2)
        });
      }, 50);
    }, 150);
  };

  const title = type === 'login' ? 'Log in to ClientComm' : 'Sign up for ClientComm';
  const subtitle = type === 'login' ? 'Welcome back' : 'Get your local phone number and free unlimited talk & text';
  const toggleMessage = type === 'login' ? 'Don\'t have an account?' : 'Already have an account?';
  const toggleAction = type === 'login' ? 'Sign Up' : 'Log In';
  const toggleRoute = type === 'login' ? '/register' : '/login';

  // Only render when ready or visible (prevents flash of white)
  if (!ready && !visible) {
    return null;
  }
  
  return (
    <Portal>
      <Modal
        visible={true} // Always visible, we control animation ourselves
        transparent={true}
        animationType="none" // Disable built-in animations
        onRequestClose={handleClose}
        statusBarTranslucent={true}
        hardwareAccelerated={true} // Use hardware acceleration for smoother animations
      >
        <TouchableWithoutFeedback onPress={handleClose}>
          <Animated.View 
            style={[
              styles.overlay, 
              overlayAnimatedStyles,
              { display: (slideAnimation.value === height && !visible) ? 'none' : 'flex' }
            ]}
          >
            <TouchableWithoutFeedback>
              <Animated.View 
                style={[
                  styles.modalContainer, 
                  animatedStyles,
                ]}
              >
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
                      key={`google-${type}`}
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
                      key={`facebook-${type}`}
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
                      key={`email-${type}`}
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
    // Add transform origin for animation
    transformOrigin: 'bottom',
    // Ensure content doesn't overflow during animation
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
    width: 30, // Match close button width for centering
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