import React, { useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import AnimatedOnboardingCarousel from '../components/AnimatedOnboardingCarousel';
import AuthModal from '../components/AuthModal';
import { 
  FootballIcon, 
  ChatBubbleIcon, 
  SkullIcon, 
  GlobeIcon,
  InfinityIcon,
  PhoneIcon,
  MessageIcon,
  MoneyIcon
} from '../components/AnimatedIcons';

// Define carousel items with background colors and animated icons
const carouselItems = [
  {
    id: '1',
    title: 'Welcome to phone service made simple',
    description: 'Free unlimited calling & texting',
    backgroundColor: '#000000',
    icons: [
      {
        icon: <ChatBubbleIcon />,
        position: { top: 210, left: 70 },
        size: 50,
        delay: 300
      },
      {
        icon: <SkullIcon />,
        position: { top: 150, left: 230 },
        size: 50,
        delay: 600
      },
      {
        icon: <FootballIcon />,
        position: { top: 350, left: 280 },
        size: 50,
        delay: 900
      }
    ]
  },
  {
    id: '2',
    title: 'Pick a free local phone number in the area code of your choice',
    description: '',
    backgroundColor: '#FF88E2',
    icons: [
      {
        icon: <PhoneIcon />,
        position: { top: 200, left: 120 },
        size: 60,
        delay: 500
      }
    ]
  },
  {
    id: '3',
    title: 'With free unlimited calling & texting to USA and Canada',
    description: '',
    backgroundColor: '#88FF95',
    icons: [
      {
        icon: <InfinityIcon />,
        position: { top: 150, left: 130 },
        size: 60,
        delay: 300
      },
      {
        icon: <MessageIcon />,
        position: { top: 250, left: 70 },
        size: 50,
        delay: 600
      },
      {
        icon: <PhoneIcon />,
        position: { top: 250, left: 290 },
        size: 50,
        delay: 900
      }
    ]
  },
  {
    id: '4',
    title: 'So you can stay in touch anywhere you go without paying a cent',
    description: '',
    backgroundColor: '#FFD64D',
    icons: [
      {
        icon: <GlobeIcon />,
        position: { top: 160, left: 180 },
        size: 60,
        delay: 400
      },
      {
        icon: <MoneyIcon />,
        position: { top: 250, left: 110 },
        size: 50,
        delay: 700
      }
    ]
  }
];

export default function WelcomeScreen() {
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [modalType, setModalType] = useState<'login' | 'signup'>('signup');

  const handleOpenSignup = () => {
    setModalType('signup');
    setAuthModalVisible(true);
  };

  const handleOpenLogin = () => {
    setModalType('login');
    setAuthModalVisible(true);
  };

  const handleToggleAuthType = (type: 'login' | 'signup') => {
    setModalType(type);
  };

  return (
    <>
      <View style={styles.container}>
        <StatusBar style="light" />
        
        {/* Animated carousel with slides */}
        <AnimatedOnboardingCarousel 
          items={carouselItems} 
          autoSlideInterval={6000} 
        />
        
        {/* Bottom buttons */}
        <View style={styles.buttonContainer}>
          <Button
            mode="contained"
            style={styles.signUpButton}
            labelStyle={styles.buttonLabel}
            onPress={handleOpenSignup}
          >
            Sign Up
          </Button>

          <Button
            mode="contained"
            style={styles.loginButton}
            labelStyle={styles.buttonLabel}
            onPress={handleOpenSignup}
          >
            Log in
          </Button>
        </View>
      </View>
      
      {/* Auth modal for sign-up and login (rendered outside the main view for proper stacking) */}
      <AuthModal 
        visible={authModalVisible} 
        type={modalType}
        onClose={() => setAuthModalVisible(false)}
        onToggleType={handleToggleAuthType}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    alignItems: 'center',
    zIndex: 50,
  },
  signUpButton: {
    width: '100%',
    borderRadius: 30,
    paddingVertical: 8,
    backgroundColor: '#000',
  },
  loginButton: {
    width: '100%',
    borderRadius: 30,
    paddingVertical: 8,
    backgroundColor: '#8F0B0B',
    marginTop: 10,
  },
  buttonLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    paddingVertical: 4,
  },
  loginText: {
    marginTop: 20,
    fontSize: 14,
    color: 'white',
  },
  loginLink: {
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  }
});
