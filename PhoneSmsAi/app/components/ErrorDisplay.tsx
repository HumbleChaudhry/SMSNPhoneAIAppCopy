import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Add proper interface for component props
interface ErrorDisplayProps {
  errorMessage: string;
}

// Change to default export
export default function ErrorDisplay({ errorMessage }: ErrorDisplayProps) {
  return (
    <View style={[styles.errorContainer, { borderColor: '#8F0B0B' }]}>
      <Text style={{ color: '#8F0B0B' }}>
        {errorMessage}
      </Text>
    </View>
  );
}

// Add styles
const styles = StyleSheet.create({
  errorContainer: {
    padding: 10,
    margin: 10,
    borderWidth: 1,
    borderRadius: 5,
    backgroundColor: '#FFEEEE',
  }
}); 