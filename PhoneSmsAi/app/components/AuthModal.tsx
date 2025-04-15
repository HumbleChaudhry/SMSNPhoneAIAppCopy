import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { 
  View, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  TouchableWithoutFeedback,
  Platform,
  Dimensions
} from 'react-native';
import { Text, Divider, Portal } from 'react-native-paper';
import { useRouter } from 'expo-router';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming,
  Easing,
  runOnJS,
  cancelAnimation,
  interpolate,
  Extrapolate
} from 'react-native-reanimated';
import { useAuth } from '../../contexts/AuthContext';
import { AntDesign, MaterialCommunityIcons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';

const { height, width } = Dimensions.get('window');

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
  const [isRendered, setIsRendered] = useState(false);
  
  // We'll use this state to control what content is displayed
  const [displayedType, setDisplayedType] = useState<'login' | 'signup'>(type);
  
  // Animation values
  const slideAnimation = useSharedValue(height);
  const contentOpacity = useSharedValue(1);
  const contentScale = useSharedValue(0.95);
  const overlayOpacity = useSharedValue(0);
  
  // Animation value for toggle transition
  const toggleAnimation = useSharedValue(0);
  // Flag to track if we're in transition
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Handle modal visibility
  useEffect(() => {
    // When opening
    if (visible) {
      setIsRendered(true);
      setDisplayedType(type);
      
      // Cancel any ongoing animations to prevent conflicts
      cancelAnimation(slideAnimation);
      cancelAnimation(overlayOpacity);
      cancelAnimation(contentOpacity);
      cancelAnimation(contentScale);
      
      // Start animations with proper timing and easing
      requestAnimationFrame(() => {
        overlayOpacity.value = withTiming(1, { 
          duration: 200,
          easing: Easing.out(Easing.cubic)
        });
        
        slideAnimation.value = withTiming(0, {
          duration: 280, 
          easing: Easing.out(Easing.cubic)
        });
        
        contentOpacity.value = withTiming(1, { 
          duration: 250,
          easing: Easing.out(Easing.cubic)
        });
        
        contentScale.value = withTiming(1, {
          duration: 280,
          easing: Easing.out(Easing.cubic)
        });
      });
    } 
    // When closing
    else if (isRendered) {
      // Cancel any ongoing animations
      cancelAnimation(slideAnimation);
      cancelAnimation(overlayOpacity);
      cancelAnimation(contentOpacity);
      
      // Run closing animations
      contentOpacity.value = withTiming(0, { 
        duration: 100,
        easing: Easing.in(Easing.cubic)
      });
      
      overlayOpacity.value = withTiming(0, { 
        duration: 180,
        easing: Easing.in(Easing.cubic)
      });
      
      slideAnimation.value = withTiming(height, {
        duration: 220,
        easing: Easing.in(Easing.cubic)
      }, () => {
        // Unmount only when animation completes
        runOnJS(setIsRendered)(false);
      });
    }
  }, [visible]);

  // Track type changes to trigger animations
  useEffect(() => {
    if (displayedType !== type && isRendered && !isTransitioning) {
      // Mark that we're in transition
      setIsTransitioning(true);
      
      // Set direction based on transition type (1 for login->signup, -1 for signup->login)
      const direction = type === 'login' ? -1 : 1;
      
      // Slide out animation
      toggleAnimation.value = withTiming(direction, {
        duration: 200,
        easing: Easing.inOut(Easing.cubic)
      }, () => {
        // After slide out completes, change the displayed content
        runOnJS(setDisplayedType)(type);
        
        // Reset the animation position to the opposite side
        toggleAnimation.value = -direction;
        
        // Then slide in from opposite direction
        toggleAnimation.value = withTiming(0, {
          duration: 200,
          easing: Easing.out(Easing.cubic)
        }, () => {
          // Mark transition as complete
          runOnJS(setIsTransitioning)(false);
        });
      });
    }
  }, [type, displayedType, isRendered, isTransitioning]);

  // Memoized animation styles to prevent unnecessary recalculations
  const animatedStyles = useAnimatedStyle(() => ({
    transform: [{ translateY: slideAnimation.value }]
  }), []);

  const contentAnimatedStyles = useAnimatedStyle(() => {
    // Interpolate translateX to create a full slide effect
    const translateX = interpolate(
      toggleAnimation.value,
      [-1, 0, 1],
      [width * 0.6, 0, -width * 0.6],
      Extrapolate.CLAMP
    );
    
    // Interpolate opacity to fade content during transition
    const opacity = interpolate(
      Math.abs(toggleAnimation.value),
      [0, 0.6, 1],
      [1, 0.5, 0],
      Extrapolate.CLAMP
    );
    
    return {
      opacity: contentOpacity.value * opacity,
      transform: [
        { translateX },
        { scale: contentScale.value }
      ]
    };
  }, []);
  
  const overlayAnimatedStyles = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
    backgroundColor: 'rgba(0, 0, 0, 0.5)'
  }), []);

  // Memoized handlers to prevent unnecessary re-renders
  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleGoogleSignIn = useCallback(async () => {
    if (loading || isTransitioning) return;
    
    try {
      setLoading(true);
      
      const result = await signInWithOAuth('google');
      
      if (result.error) {
        if (result.error.message.includes('provider is not enabled')) {
          console.error('Google provider not enabled');
          return;
        }
        throw result.error;
      }
      
      if (!result.url) return;
      
      // For mobile, open browser auth session
      if (Platform.OS !== 'web') {
        const browserResult = await WebBrowser.openAuthSessionAsync(
          result.url, 
          'clientcomm://auth/callback'
        );
        
        if (browserResult.type === 'success') {
          handleClose();
        }
      }
    } catch (err) {
      console.error('Google sign-in error:', err);
    } finally {
      setLoading(false);
    }
  }, [loading, isTransitioning, signInWithOAuth, handleClose]);

  const handleFacebookSignIn = useCallback(async () => {
    if (loading || isTransitioning) return;
    
    try {
      setLoading(true);
      
      const result = await signInWithOAuth('facebook');
      
      if (result.error || !result.url) return;
      
      // For mobile, open browser auth session
      if (Platform.OS !== 'web') {
        const browserResult = await WebBrowser.openAuthSessionAsync(
          result.url, 
          'clientcomm://auth/callback'
        );
        
        if (browserResult.type === 'success') {
          handleClose();
        }
      }
    } catch (err) {
      console.error('Facebook sign-in error:', err);
    } finally {
      setLoading(false);
    }
  }, [loading, isTransitioning, signInWithOAuth, handleClose]);

  const handleEmailAuth = useCallback(() => {
    if (isTransitioning) return;
    
    onClose();
    
    // Navigate after a short delay for animation
    const route = displayedType === 'login' ? '/login' : '/register';
    setTimeout(() => router.push(route), 80);
  }, [router, displayedType, onClose, isTransitioning]);

  const handleToggleType = useCallback(() => {
    if (isTransitioning) return; // Prevent multiple transitions
    onToggleType(displayedType === 'login' ? 'signup' : 'login');
  }, [displayedType, onToggleType, isTransitioning]);

  // Memoize static text values
  const modalTexts = useMemo(() => ({
    title: displayedType === 'login' ? 'Log in to ClientComm' : 'Sign up for ClientComm',
    subtitle: displayedType === 'login' ? 'Welcome back' : 'Get your local phone number and free unlimited talk & text',
    toggleMessage: displayedType === 'login' ? 'Don\'t have an account?' : 'Already have an account?',
    toggleAction: displayedType === 'login' ? 'Sign Up' : 'Log In',
    googleAction: displayedType === 'login' ? 'Continue with Google' : 'Sign Up with Google',
    facebookAction: displayedType === 'login' ? 'Continue with Facebook' : 'Sign Up with Facebook',
    emailAction: displayedType === 'login' ? 'Log In with Email' : 'Sign Up with Email'
  }), [displayedType]);

  if (!isRendered) {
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
          <Animated.View style={[styles.overlay, overlayAnimatedStyles]}>
            <TouchableWithoutFeedback>
              <Animated.View style={[styles.modalContainer, animatedStyles]}>
                <View style={styles.header}>
                  <TouchableOpacity onPress={handleClose} style={styles.closeButton} activeOpacity={0.7}>
                    <AntDesign name="close" size={24} color="#333" />
                  </TouchableOpacity>
                  <Text style={styles.headerTitle}>{modalTexts.title}</Text>
                  <View style={styles.emptySpace} />
                </View>
                
                <Animated.View style={contentAnimatedStyles}>
                  <View style={styles.subtitleContainer}>
                    <Text style={styles.subtitle}>{modalTexts.subtitle}</Text>
                  </View>
                  
                  <View style={styles.buttonContainer}>
                    <TouchableOpacity 
                      style={[styles.providerButton, loading && styles.providerButtonDisabled]}
                      onPress={handleGoogleSignIn}
                      disabled={loading || isTransitioning}
                      activeOpacity={0.8}
                    >
                      <View style={styles.providerIconContainer}>
                        <AntDesign name="google" size={24} color="#4285F4" />
                      </View>
                      <Text style={styles.providerButtonText}>{modalTexts.googleAction}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.providerButton, loading && styles.providerButtonDisabled]}
                      onPress={handleFacebookSignIn}
                      disabled={loading || isTransitioning}
                      activeOpacity={0.8}
                    >
                      <View style={styles.providerIconContainer}>
                        <AntDesign name="facebook-square" size={24} color="#3b5998" />
                      </View>
                      <Text style={styles.providerButtonText}>{modalTexts.facebookAction}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.providerButton, loading && styles.providerButtonDisabled]}
                      onPress={handleEmailAuth}
                      disabled={loading || isTransitioning}
                      activeOpacity={0.8}
                    >
                      <View style={styles.providerIconContainer}>
                        <MaterialCommunityIcons name="email-outline" size={24} color="#555" />
                      </View>
                      <Text style={styles.providerButtonText}>{modalTexts.emailAction}</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.dividerContainer}>
                    <Divider style={styles.divider} />
                    <Text style={styles.toggleAccountText}>{modalTexts.toggleMessage}</Text>
                    <TouchableOpacity 
                      onPress={handleToggleType} 
                      activeOpacity={0.7}
                      disabled={isTransitioning}
                    >
                      <Text style={styles.toggleLink}>{modalTexts.toggleAction}</Text>
                    </TouchableOpacity>
                  </View>
                </Animated.View>
                
                {/* Static terms text outside the animated content */}
                <View style={styles.termsContainer}>
                  <Text style={styles.termsText}>
                    By signing up or continuing, you acknowledge and agree to the{' '}
                    <Text style={styles.termsLink}>Terms of Use</Text>, <Text style={styles.termsLink}>911 Disclosures</Text>{' '}
                    and <Text style={styles.termsLink}>Privacy Policy</Text>.
                  </Text>
                </View>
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
    height: 520,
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
  subtitleContainer: {
    height: 40,
    marginBottom: 30,
    justifyContent: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#555',
    textAlign: 'center',
  },
  buttonContainer: {
    marginBottom: 20,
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
  termsContainer: {
    marginTop: 10,
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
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