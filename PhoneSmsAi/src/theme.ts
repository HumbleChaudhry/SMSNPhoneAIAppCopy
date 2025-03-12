import { DefaultTheme } from 'react-native-paper';

export const appColors = {
  primary: '#8F0B0B',  // Changed from #8f0b0b
  secondary: '#007AFF',
  background: '#F6F8FA',
  success: '#28a745',
  warning: '#ffc107',
  error: '#dc3545',
  text: '#333333',
  placeholder: '#999999',
  backdrop: 'rgba(0, 0, 0, 0.5)',
};

export const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: appColors.primary,
    accent: appColors.secondary,
    background: appColors.background,
    surface: '#ffffff',
    error: appColors.error,
    text: appColors.text,
    placeholder: appColors.placeholder,
  },
}; 