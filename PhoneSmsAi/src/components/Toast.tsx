import React from 'react';
import { Snackbar, Surface, Text, Button } from 'react-native-paper';
import { create } from 'zustand';
import { View, StyleSheet } from 'react-native';

interface ToastAction {
  label: string;
  onPress: () => void;
}

interface ToastOptions {
  message: string;
  description?: string;
  type?: 'success' | 'error' | 'info';
  duration?: number;
  action?: ToastAction;
}

interface ToastState {
  options: ToastOptions | null;
  visible: boolean;
}

interface ToastStore extends ToastState {
  show: (options: ToastOptions) => void;
  hide: () => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  options: null,
  visible: false,
  show: (options) => {
    set({ options, visible: true });
    
    // Auto hide after duration if specified
    if (options.duration) {
      setTimeout(() => {
        set((state) => {
          // Only hide if this is still the same toast
          if (state.options?.message === options.message) {
            return { visible: false };
          }
          return state;
        });
      }, options.duration);
    }
  },
  hide: () => set({ visible: false }),
}));

export function Toast() {
  const { options, visible, hide } = useToastStore();
  
  if (!options) return null;
  
  const { message, description, type = 'info', action } = options;

  const backgroundColor = type === 'success' ? '#34C759' 
    : type === 'error' ? '#8F0B0B' 
    : '#007AFF';

  const handleAction = () => {
    if (action?.onPress) {
      action.onPress();
    }
    hide();
  };

  return (
    <Snackbar
      visible={visible}
      onDismiss={hide}
      duration={Infinity} // We handle duration manually
      style={{ backgroundColor: 'transparent' }}
      wrapperStyle={styles.snackbarWrapper}
    >
      <Surface style={[styles.toastContainer, { backgroundColor }]}>
        <View style={styles.textContainer}>
          <Text style={styles.message}>{message}</Text>
          {description && <Text style={styles.description}>{description}</Text>}
        </View>
        <View style={styles.actionContainer}>
          {action ? (
            <Button 
              mode="text" 
              textColor="white" 
              onPress={handleAction}
              style={styles.actionButton}
            >
              {action.label}
            </Button>
          ) : (
            <Button 
              mode="text" 
              textColor="white" 
              onPress={hide}
              style={styles.actionButton}
            >
              Dismiss
            </Button>
          )}
        </View>
      </Surface>
    </Snackbar>
  );
}

const styles = StyleSheet.create({
  snackbarWrapper: {
    position: 'absolute',
    bottom: 70, // Position above tab bar
    left: 0,
    right: 0,
  },
  toastContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  textContainer: {
    flex: 1,
    marginRight: 8,
  },
  message: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  description: {
    color: 'white',
    fontSize: 14,
    opacity: 0.9,
    marginTop: 4,
  },
  actionContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButton: {
    marginHorizontal: 0,
    minWidth: 80,
  }
}); 