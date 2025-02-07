import { Redirect } from 'expo-router';

// This file is just for redirection and won't show up in tabs
// because it doesn't have a corresponding Tabs.Screen in _layout.tsx
export default function AppIndex() {
  return <Redirect href="/(app)/dashboard" />;
}
