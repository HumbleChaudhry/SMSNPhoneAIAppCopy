import React, { useEffect } from 'react';
import { useSegments, useRootNavigationState, router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyStore } from '../stores/CompanyStore';

// Define public routes that don't require company context
const PUBLIC_ROUTES = [
  'company-select',
  'company/register',
  'app-settings',
  'sign-in',
  'sign-up'
];

export function NavigationGuard() {
  const { user } = useAuth();
  const { company } = useCompanyStore();
  const segments = useSegments();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    // Don't do anything until navigation is ready
    if (!navigationState?.key) return;

    const currentPath = segments.join('/');

    // Delay navigation to next tick to ensure layout is mounted
    const timer = setTimeout(() => {
      if (!user && !currentPath.includes('(auth)')) {
        router.replace('/(auth)/sign-in');
        return;
      }

      if (user && !company) {
        if (
          !currentPath.includes('company-select') &&
          !currentPath.includes('company/register') &&
          !currentPath.includes('app-settings')  // Add this exception
        ) {
          router.replace('/(auth)/company-select');
        }
        return;
      }

      if (user && company && currentPath.includes('(auth)')) {
        router.replace('/(app)/dashboard');
        return;
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [navigationState?.key, user?.id, company?.id, segments[0]]);

  // This component doesn't render anything, it just handles navigation logic
  return null;
}
