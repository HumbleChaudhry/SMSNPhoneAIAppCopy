import React from 'react';
import { Snackbar } from 'react-native-paper';
import { create } from 'zustand';

interface ToastStore {
  message: string | null;
  type: 'success' | 'error' | 'info';
  show: boolean;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  hideToast: () => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  message: null,
  type: 'info',
  show: false,
  showToast: (message, type = 'info') => set({ message, type, show: true }),
  hideToast: () => set({ show: false }),
}));

export function Toast() {
  const { message, show, type, hideToast } = useToastStore();

  const backgroundColor = type === 'success' ? '#34C759' 
    : type === 'error' ? '#8F0B0B' 
    : '#007AFF';

  return (
    <Snackbar
      visible={show}
      onDismiss={hideToast}
      duration={3000}
      style={{ backgroundColor }}
      action={{
        label: 'Dismiss',
        onPress: hideToast,
      }}
    >
      {message}
    </Snackbar>
  );
} 