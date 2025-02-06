import { Redirect } from 'expo-router';

export default function Index() {
  // TODO: Check authentication status and redirect accordingly
  return <Redirect href="/(auth)" />;
}
