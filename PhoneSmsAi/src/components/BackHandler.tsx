import { useEffect } from 'react';
import { BackHandler as RNBackHandler } from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import { useCompanyStore } from '../stores/CompanyStore';

export function useBackHandler() {
  const router = useRouter();
  const segments = useSegments();
  const { company } = useCompanyStore();

  useEffect(() => {
    const handleBack = () => {
      const currentPath = segments.join('/');

      // Don't allow back navigation from company select if user has no company
      if (currentPath === '(auth)/company/select' && !company) {
        return true; // Prevent default back behavior
      }

      // If in app routes, go back to previous screen
      if (currentPath.startsWith('(app)')) {
        router.back();
        return true;
      }

      return false; // Let system handle back
    };

    RNBackHandler.addEventListener('hardwareBackPress', handleBack);
    return () =>
      RNBackHandler.removeEventListener('hardwareBackPress', handleBack);
  }, [segments, company]);
}
