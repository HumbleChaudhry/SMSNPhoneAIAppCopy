import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button, Surface } from 'react-native-paper';
import { Link } from 'expo-router';
import { MessageSquareText } from 'lucide-react-native';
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
      <Surface style={styles.card}>
        <View style={styles.logoContainer}>
          <MessageSquareText size={40} color="#8F0B0B" />
          <Text style={styles.logoText}>
            Client<Text style={styles.commText}>Comm</Text>
          </Text>
        </View>

        <OnboardingCarousel items={carouselItems} />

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
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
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
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    marginTop: 10,
  },
  logoText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
    marginLeft: 8,
  },
  commText: {
    color: '#8F0B0B',
  },
  signUpButton: {
    marginTop: 8,
    paddingVertical: 6,
    borderRadius: 6,
    marginBottom: 16,
  },
  loginButton: {
    borderColor: '#8F0B0B',
    borderWidth: 1,
    paddingVertical: 6,
    borderRadius: 6,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    paddingVertical: 2,
  },
});
