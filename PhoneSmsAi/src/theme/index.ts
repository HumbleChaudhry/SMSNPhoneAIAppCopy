import { MD3LightTheme } from 'react-native-paper';

export const appColors = {
  primary: '#8f0b0b',
  secondary: '#000000',
  accent: '#ff3333',
  background: '#ffffff',
  surface: '#ffffff',
  text: '#000000',
  error: '#B00020',
};

export const appTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: appColors.primary,
    secondary: appColors.secondary,
    accent: appColors.accent,
    background: appColors.background,
    surface: appColors.surface,
    text: appColors.text,
    error: appColors.error,
  },
}; 