import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { appColors } from '../../../src/theme';

interface KeypadProps {
  onDigitPress: (digit: string) => void;
}

export default function Keypad({ onDigitPress }: KeypadProps) {
  const keypadDigits = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['*', '0', '#'],
  ];

  const keypadLetters: { [key: string]: string } = {
    '0': '+',
    '1': '',
    '2': 'ABC',
    '3': 'DEF',
    '4': 'GHI',
    '5': 'JKL',
    '6': 'MNO',
    '7': 'PQRS',
    '8': 'TUV',
    '9': 'WXYZ',
    '*': '',
    '#': '',
  };

  const renderDigit = (digit: string) => {
    return (
      <TouchableOpacity
        key={digit}
        style={styles.digitButton}
        onPress={() => onDigitPress(digit)}
        activeOpacity={0.7}
      >
        <Text style={styles.digitText}>{digit}</Text>
        <Text style={styles.lettersText}>{keypadLetters[digit]}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {keypadDigits.map((row, rowIndex) => (
        <View key={`row-${rowIndex}`} style={styles.row}>
          {row.map((digit) => renderDigit(digit))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  digitButton: {
    width: 75,
    height: 75,
    borderRadius: 40,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
  },
  digitText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: appColors.text,
  },
  lettersText: {
    fontSize: 10,
    color: '#777',
    marginTop: 2,
  },
});
