import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Modal, Portal, Text } from 'react-native-paper';
import { styles } from './styles';

interface ColorPickerProps {
  visible: boolean;
  onDismiss: () => void;
  onColorSelected: (color: string) => void;
  initialColor: string;
}

const COLORS = [
  // Material colors
  '#F44336', '#E91E63', '#9C27B0', '#673AB7', '#3F51B5', '#2196F3', 
  '#03A9F4', '#00BCD4', '#009688', '#4CAF50', '#8BC34A', '#CDDC39',
  '#FFEB3B', '#FFC107', '#FF9800', '#FF5722', '#795548', '#9E9E9E',
  '#607D8B', '#000000', '#FFFFFF',
  // Additional shades
  '#212121', '#424242', '#616161', '#757575', '#BDBDBD', '#E0E0E0',
];

const ColorPicker: React.FC<ColorPickerProps> = ({
  visible,
  onDismiss,
  onColorSelected,
  initialColor,
}) => {
  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={styles.modal}
      >
        <Text style={styles.title}>Choose a Color</Text>
        <View style={styles.colorGrid}>
          {COLORS.map((color) => (
            <TouchableOpacity
              key={color}
              onPress={() => onColorSelected(color)}
              style={[
                styles.colorSwatch,
                { backgroundColor: color },
                color === initialColor && styles.selectedSwatch,
              ]}
            />
          ))}
        </View>
      </Modal>
    </Portal>
  );
};

export default ColorPicker; 