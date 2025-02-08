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

    // If no user, redirect to sign-in
    if (!user && !currentPath.includes('(auth)')) {
      router.replace('/(auth)/sign-in');
      return;
    }

    // If user but no company, ensure they're in company selection or registration
    if (user && !company) {
      if (
        !currentPath.includes('company-select') &&
        !currentPath.includes('company/register')
      ) {
        router.replace('/(auth)/company-select');
      }
      return;
    }

    // If user and company, ensure they're not in auth routes
    if (user && company && currentPath.includes('(auth)')) {
      router.replace('/(app)/dashboard');
      return;
    }
  }, [navigationState?.key, user?.id, company?.id, segments[0]]);

  return null;
}
