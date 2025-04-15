import React, { useEffect } from 'react';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useRouter, usePathname } from 'expo-router';

// These are the only paths that should support landscape mode
const LANDSCAPE_ENABLED_PATHS = [
  '/messages/[id]',
  '/messages/index',
  '/(app)/messages/index',
  '/(app)/messages/[id]'
];

export function OrientationManager() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const allowLandscape = LANDSCAPE_ENABLED_PATHS.some(path => {
      // Check for exact matches
      if (path === pathname) return true;
      
      // Check for dynamic paths like /messages/[id]
      if ((path.includes('[id]') && pathname.startsWith('/messages/')) ||
          (path.includes('[id]') && pathname.startsWith('/(app)/messages/'))) {
        return true;
      }
      
      return false;
    });

    async function updateOrientation() {
      try {
        if (allowLandscape) {
          // Allow all orientations for messages screens
          await ScreenOrientation.unlockAsync();
        } else {
          // Lock to portrait for all other screens
          await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT);
        }
      } catch (error) {
        console.error('Failed to update screen orientation:', error);
      }
    }

    updateOrientation();

    return () => {
      // Cleanup (if needed)
    };
  }, [pathname]);

  return null; // This component doesn't render anything
} 