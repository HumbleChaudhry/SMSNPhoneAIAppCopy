import React from 'react';
import { SegmentedButtons as PaperSegmentedButtons } from 'react-native-paper';
import { appColors } from '../theme';

// Create a themed version of SegmentedButtons with the app's primary color at 50% opacity
export const ThemedSegmentedButtons = (props: React.ComponentProps<typeof PaperSegmentedButtons>) => {
  return (
    <PaperSegmentedButtons
      {...props}
      theme={{
        colors: {
          secondaryContainer: `${appColors.primary}80`, // Add 80 for 50% opacity in hex
          onSecondaryContainer: '#FFFFFF', // White text for better contrast
        },
      }}
    />
  );
}; 