import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { Link } from 'expo-router';
import OnboardingCarousel, { CarouselItemType } from '../components/OnboardingCarousel';

// Define carousel items based on app features
const carouselItems: CarouselItemType[] = [
  {
    id: '1',
    title: 'Grow your client relationships',
    description: 'Build long-term connections with smart messaging tools and personalized AI assistance.',
    icon: 'message-circle',
  },
  {
    id: '2',
    title: 'Easy client management',
    description: 'Organize contacts, track interactions, and keep client information at your fingertips.',
    icon: 'users',
  },
  {
    id: '3',
    title: 'AI-powered messaging',
    description: 'Save time with intelligent response suggestions and automated follow-ups.',
    icon: 'zap',
  },
  {
    id: '4',
    title: 'Build your business with no hassle',
    description: 'Manage client communications easily with no setup fees and no complicated systems.',
    icon: 'trending-up',
  },
];

export default function WelcomeScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <OnboardingCarousel items={carouselItems} />

      <View style={styles.buttonContainer}>
        <Link href="/register" asChild>
          <Button
            mode="contained"
            style={styles.signUpButton}
            buttonColor="#8F0B0B"
            labelStyle={styles.buttonLabel}
          >
            Sign up
          </Button>
        </Link>

        <Link href="/login" asChild>
          <Button
            mode="outlined"
            style={styles.loginButton}
            textColor="#8F0B0B"
            labelStyle={styles.buttonLabel}
          >
            Log in
          </Button>
        </Link>
      </View>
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  buttonContainer: {
    marginTop: 30,
    width: '100%',
  },
  signUpButton: {
    marginBottom: 12,
    borderRadius: 30,
    height: 50,
    justifyContent: 'center',
  },
  loginButton: {
    borderColor: '#8F0B0B',
    borderWidth: 1,
    borderRadius: 30,
    height: 50,
    justifyContent: 'center',
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
