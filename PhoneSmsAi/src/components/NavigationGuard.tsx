import React, { useEffect } from 'react';
import { useSegments, useRootNavigationState, router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyStore } from '../stores/CompanyStore';

export function NavigationGuard() {
  const { user } = useAuth();
  const { company } = useCompanyStore();
  const segments = useSegments();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    if (!navigationState?.key) return;

    const currentPath = segments.join('/');

    console.log('NavigationGuard state:', {
      hasUser: !!user,
      userId: user?.id,
      hasCompany: !!company,
      companyId: company?.id,
      currentPath,
      segments,
    });

    // If we have a user, redirect to company-select
    if (user && currentPath.includes('(auth)')) {
      console.log('User logged in - redirecting to company select');
      router.replace('/company-select');
      return;
    }

    // If no user, ensure we're on sign-in
    if (!user && !currentPath.includes('sign-in')) {
      console.log('No user - redirecting to sign-in');
      router.replace('/(auth)/sign-in');
      return;
    }

    // If we have both user and company, go to dashboard
    if (user && company && currentPath.includes('(auth)')) {
      console.log('User and company present - redirecting to dashboard');
      router.replace('/(app)/dashboard');
      return;
    }
  }, [navigationState?.key, user?.id, company?.id, segments[0]]);

  return null;
}
