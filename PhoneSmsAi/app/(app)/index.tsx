import { Redirect } from 'expo-router';

// Add options to hide this from tabs
export const unstable_settings = {
  initialRouteName: 'dashboard',
};

// This file is just for redirection and won't show up in tabs
// because it doesn't have a corresponding Tabs.Screen in _layout.tsx
export default function Index() {
  return <Redirect href="/(app)/dashboard" />;
}
