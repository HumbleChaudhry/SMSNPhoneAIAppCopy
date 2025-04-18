import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Button, IconButton } from 'react-native-paper';
import { useClientStore } from '../../../src/stores/ClientStore';
import ColorPicker from '../components/ColorPicker';
import { ChatTheme } from '../types';

interface ThemeScreenProps {
  clientId: string;
  initialTheme: ChatTheme;
  onBack: () => void;
  onThemeUpdated: (theme: ChatTheme) => void;
}

const ThemeScreen: React.FC<ThemeScreenProps> = ({ 
  clientId, 
  initialTheme, 
  onBack,
  onThemeUpdated
}) => {
  const { clients, updateClient } = useClientStore();
  const client = clients.find(c => c.id === clientId);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [selectedColorType, setSelectedColorType] = useState<keyof ChatTheme | null>(null);
  
  // Ensure default values for all theme properties
  const [theme, setTheme] = useState<ChatTheme>({
    headerBackground: initialTheme.headerBackground || '#007AFF',
    bubbleOutgoing: initialTheme.bubbleOutgoing || '#007AFF',
    textOutgoing: initialTheme.textOutgoing || '#FFFFFF',
    bubbleIncoming: initialTheme.bubbleIncoming || '#E9E9EB',
    textIncoming: initialTheme.textIncoming || '#000000',
    background: initialTheme.background || '#FFFFFF',
  });

  const openColorPicker = (colorType: keyof ChatTheme) => {
    setSelectedColorType(colorType);
    setShowColorPicker(true);
  };

  const handleColorChange = (color: string) => {
    if (selectedColorType) {
      setTheme(prev => ({
        ...prev,
        [selectedColorType]: color
      }));
    }
  };

  const saveTheme = async () => {
    try {
      await updateClient(clientId, {
        chat_theme: theme
      });
      onThemeUpdated(theme);
    } catch (error) {
      console.error('Failed to save theme:', error);
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left" 
          onPress={onBack}
          iconColor="#fff"
        />
        <Text style={styles.title}>Chat Theme</Text>
      </View>

      {/* Preview Section */}
      <View style={[styles.previewSection, { backgroundColor: theme.background || '#FFFFFF' }]}>
        <View style={[styles.previewHeader, { backgroundColor: theme.headerBackground || '#007AFF' }]}>
          <Text style={styles.previewHeaderText}>Preview</Text>
        </View>
        
        {/* Message Preview */}
        <View style={styles.messagesPreview}>
          <View style={[styles.messageBubble, styles.incomingBubble, { backgroundColor: theme.bubbleIncoming || '#E9E9EB' }]}>
            <Text style={[styles.messageText, { color: theme.textIncoming || '#000000' }]}>
              Hey, how are you?
            </Text>
          </View>
          
          <View style={[styles.messageBubble, styles.outgoingBubble, { backgroundColor: theme.bubbleOutgoing || '#007AFF' }]}>
            <Text style={[styles.messageText, { color: theme.textOutgoing || '#FFFFFF' }]}>
              I'm doing great, thanks!
            </Text>
          </View>
        </View>
      </View>

      {/* Color Options */}
      <View style={styles.colorOptions}>
        <ColorOption
          label="Header Color"
          color={theme.headerBackground || '#007AFF'}
          onPress={() => openColorPicker('headerBackground')}
        />
        <ColorOption
          label="Outgoing Bubble"
          color={theme.bubbleOutgoing || '#007AFF'}
          onPress={() => openColorPicker('bubbleOutgoing')}
        />
        <ColorOption
          label="Outgoing Text"
          color={theme.textOutgoing || '#FFFFFF'}
          onPress={() => openColorPicker('textOutgoing')}
        />
        <ColorOption
          label="Incoming Bubble"
          color={theme.bubbleIncoming || '#E9E9EB'}
          onPress={() => openColorPicker('bubbleIncoming')}
        />
        <ColorOption
          label="Incoming Text"
          color={theme.textIncoming || '#000000'}
          onPress={() => openColorPicker('textIncoming')}
        />
        <ColorOption
          label="Background"
          color={theme.background || '#FFFFFF'}
          onPress={() => openColorPicker('background')}
        />
      </View>

      <Button 
        mode="contained" 
        onPress={saveTheme}
        style={styles.saveButton}
      >
        Save Changes
      </Button>

      <ColorPicker
        visible={showColorPicker}
        onDismiss={() => setShowColorPicker(false)}
        onColorSelected={(color) => {
          handleColorChange(color);
          setShowColorPicker(false);
        }}
        initialColor={selectedColorType ? (theme[selectedColorType] || '#000000') : '#000000'}
      />
    </ScrollView>
  );
}

// Helper component for color options
interface ColorOptionProps {
  label: string;
  color: string;
  onPress: () => void;
}

const ColorOption: React.FC<ColorOptionProps> = ({ label, color, onPress }) => (
  <TouchableOpacity style={styles.colorOption} onPress={onPress}>
    <Text style={styles.colorLabel}>{label}</Text>
    <View style={[styles.colorPreview, { backgroundColor: color }]} />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 8,
  },
  previewSection: {
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  previewHeader: {
    padding: 16,
    alignItems: 'center',
  },
  previewHeaderText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  messagesPreview: {
    padding: 16,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 20,
    marginVertical: 4,
  },
  incomingBubble: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  outgoingBubble: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  messageText: {
    fontSize: 16,
  },
  colorOptions: {
    padding: 16,
  },
  colorOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#333',
  },
  colorLabel: {
    color: '#fff',
    fontSize: 16,
  },
  colorPreview: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  saveButton: {
    margin: 16,
  },
});

export default ThemeScreen; 