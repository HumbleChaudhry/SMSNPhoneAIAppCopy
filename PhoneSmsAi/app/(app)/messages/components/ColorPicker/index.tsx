import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Modal, Portal, Text } from 'react-native-paper';
import { ChatTheme, ColorPresets } from '../../types';
import { styles } from './styles';

interface ColorPickerProps {
  visible: boolean;
  onDismiss: () => void;
  editingColor: keyof ChatTheme | null;
  currentTheme: ChatTheme;
  presets: ColorPresets;
  onSelectColor: (color: string) => void;
}

const ColorPicker: React.FC<ColorPickerProps> = ({
  visible,
  onDismiss,
  editingColor,
  currentTheme,
  presets,
  onSelectColor,
}) => {
  if (!editingColor) return null;

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={styles.modal}
      >
        <Text style={styles.title}>
          Pick {editingColor.replace(/([A-Z])/g, ' $1').toLowerCase()}
        </Text>
        <View style={styles.colorGrid}>
          {presets[editingColor]?.map((preset) => (
            <TouchableOpacity
              key={`${editingColor}-${preset.id}`}
              onPress={() => onSelectColor(preset.color)}
              style={[
                styles.colorSwatch,
                { backgroundColor: preset.color },
                currentTheme[editingColor] === preset.color && styles.selectedSwatch
              ]}
            />
          ))}
        </View>
      </Modal>
    </Portal>
  );
};

export default ColorPicker; 