import { Stack } from 'expo-router';

export default function CompanyLayout() {
  return (
    <Stack 
      screenOptions={{ 
        headerShown: false,
        animation: 'none'
      }}
    >
      <Stack.Screen 
        name="select"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen 
        name="register"
        options={{
          headerShown: false,
        }}
      />
    </Stack>
  );
} 