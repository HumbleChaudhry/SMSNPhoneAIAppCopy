import React, { useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import AnimatedOnboardingCarousel from '../components/AnimatedOnboardingCarousel';
import AuthModal from '../components/AuthModal';
import {
  ClientsIcon,
  CompaniesIcon,
  AIIcon,
  ScheduleIcon,
  AutomationIcon,
  ReminderIcon,
  MessageIcon,
  PhoneIcon,
} from '../components/AnimatedIcons';

// Define carousel items with background colors and animated icons
const carouselItems = [
  {
    id: '1',
    title: 'Welcome to ClientComm',
    description:
      'Seamlessly manage client communications\nand grow your business with\nsmart automation',
    backgroundColor: '#000000',
    icons: [
      {
        icon: <MessageIcon />,
        position: { top: 200, left: 80 },
        size: 60,
        delay: 300,
      },
      {
        icon: <ClientsIcon />,
        position: { top: 140, left: 200 },
        size: 50,
        delay: 600,
      },
      {
        icon: <PhoneIcon />,
        position: { top: 300, left: 250 },
        size: 50,
        delay: 900,
      },
    ],
  },
  {
    id: '2',
    title: 'Manage Multiple Companies',
    description:
      'Organize your clients by company with\nseparate databases, making it easy to\nmanage multiple businesses all in one place',
    backgroundColor: '#50C878', // Green
    icons: [
      {
        icon: <CompaniesIcon />,
        position: { top: 130, left: 180 },
        size: 70,
        delay: 300,
      },
      {
        icon: <ClientsIcon />,
        position: { top: 230, left: 100 },
        size: 50,
        delay: 600,
      },
      {
        icon: <ClientsIcon />,
        position: { top: 240, left: 270 },
        size: 50,
        delay: 900,
      },
    ],
  },
  {
    id: '3',
    title: 'AI-Powered Messaging',
    description:
      'Let our AI handle client inquiries,\nprovide information, and even\nschedule appointments automatically',
    backgroundColor: '#8E44AD', // Purple
    icons: [
      {
        icon: <AIIcon />,
        position: { top: 150, left: 180 },
        size: 70,
        delay: 300,
      },
      {
        icon: <MessageIcon />,
        position: { top: 250, left: 100 },
        size: 50,
        delay: 600,
      },
      {
        icon: <ScheduleIcon />,
        position: { top: 250, left: 270 },
        size: 50,
        delay: 900,
      },
    ],
  },
  {
    id: '4',
    title: 'Smart Scheduling',
    description:
      'Effortlessly manage appointments\nwith AI-assisted scheduling that\nsyncs with your calendar',
    backgroundColor: '#FF7F50', // Coral
    icons: [
      {
        icon: <ScheduleIcon />,
        position: { top: 150, left: 180 },
        size: 70,
        delay: 400,
      },
      {
        icon: <AIIcon />,
        position: { top: 260, left: 120 },
        size: 50,
        delay: 700,
      },
      {
        icon: <ClientsIcon />,
        position: { top: 240, left: 250 },
        size: 50,
        delay: 1000,
      },
    ],
  },
  {
    id: '5',
    title: 'Automated Follow-ups',
    description:
      'Create custom message generators\nfor reminders, follow-ups and promotions\nthat keep your clients engaged',
    backgroundColor: '#34495E', // Dark blue
    icons: [
      {
        icon: <AutomationIcon />,
        position: { top: 150, left: 180 },
        size: 70,
        delay: 300,
      },
      {
        icon: <ReminderIcon />,
        position: { top: 250, left: 100 },
        size: 50,
        delay: 600,
      },
      {
        icon: <MessageIcon />,
        position: { top: 250, left: 260 },
        size: 50,
        delay: 900,
      },
    ],
  },
];

export default function WelcomeScreen() {
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [modalType, setModalType] = useState<'login' | 'signup'>('signup');
  const [currentSlide, setCurrentSlide] = useState(0);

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

  const handleSlideChange = (index: number) => {
    setCurrentSlide(index);
  };

  return (
    <View style={styles.rootContainer}>
      <View style={styles.container}>
        <StatusBar style="light" />

        {/* Animated carousel with slides */}
        <AnimatedOnboardingCarousel
          items={carouselItems}
          autoSlideInterval={6000}
          onSlideChange={handleSlideChange}
        />

        {/* Bottom buttons */}
        <View style={styles.buttonContainer}>
          <Button
            mode="contained"
            style={[
              styles.signUpButton,
              currentSlide === 0 && styles.signUpButtonFirstSlide,
            ]}
            labelStyle={[
              styles.buttonLabel,
              currentSlide === 0 && styles.signUpLabelFirstSlide,
            ]}
            onPress={handleOpenSignup}
          >
            Sign Up
          </Button>

          <Button
            mode="contained"
            style={styles.loginButton}
            labelStyle={styles.buttonLabel}
            onPress={handleOpenLogin}
          >
            Log in
          </Button>
        </View>
      </View>

      {/* Auth modal for sign-up and login */}
      <AuthModal
        visible={authModalVisible}
        type={modalType}
        onClose={() => setAuthModalVisible(false)}
        onToggleType={handleToggleAuthType}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: '#000',
    width: '100%',
    height: '100%',
  },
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
    zIndex: 40,
    backgroundColor: 'transparent',
  },
  signUpButton: {
    width: '100%',
    borderRadius: 30,
    paddingVertical: 4,
    backgroundColor: '#000',
  },
  loginButton: {
    width: '100%',
    borderRadius: 30,
    paddingVertical: 4,
    backgroundColor: '#8F0B0B',
    marginTop: 10,
  },
  buttonLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    paddingVertical: 2,
  },
  loginText: {
    marginTop: 20,
    fontSize: 14,
    color: 'white',
  },
  loginLink: {
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
  signUpButtonFirstSlide: {
    backgroundColor: '#FFFFFF',
  },
  signUpLabelFirstSlide: {
    color: '#000000',
  },
});
