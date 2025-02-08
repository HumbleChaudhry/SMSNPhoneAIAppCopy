import { useEffect, useRef } from 'react';
import { useSegments } from 'expo-router';

export function useNavigationHistory() {
  const segments = useSegments();
  const historyRef = useRef<string[]>([]);

  useEffect(() => {
    const currentPath = segments.join('/');
    
    // Don't add duplicate consecutive paths
    if (historyRef.current[historyRef.current.length - 1] !== currentPath) {
      historyRef.current.push(currentPath);
      
      // Keep only last 10 routes
      if (historyRef.current.length > 10) {
        historyRef.current.shift();
      }
    }
  }, [segments]);

  return {
    history: historyRef.current,
    getPreviousRoute: () => historyRef.current[historyRef.current.length - 2],
  };
} 