import { Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';

export default function AuthLayout() {
  const { user, loading } = useAuth();

  // If still loading, show a loading indicator
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#8f0b0b" />
      </View>
    );
  }

  // Otherwise, show the auth screens
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Welcome' }} />
      <Stack.Screen name="login" options={{ title: 'Login' }} />
      <Stack.Screen name="register" options={{ title: 'Register' }} />
      <Stack.Screen
        name="reset-password/index"
        options={{ title: 'Reset Password' }}
      />
      <Stack.Screen
        name="company/register"
        options={{ title: 'Register Company' }}
      />
      <Stack.Screen
        name="company-select"
        options={{ title: 'Select Company' }}
      />
      <Stack.Screen
        name="onboarding"
        options={{ title: 'Onboarding', headerShown: false }}
      />
      <Stack.Screen name="sign-in" options={{ title: 'Sign In' }} />
    </Stack>
  );
}
