import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button, Surface, IconButton, useTheme } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useClientStore } from '../../../../src/stores/ClientStore';

const PRESET_THEMES = {
  default: {
    bubbleOutgoing: '#007AFF',
    bubbleIncoming: '#E9E9EB',
    textOutgoing: '#FFFFFF',
    textIncoming: '#000000',
    background: '#FFFFFF'
  },
  dark: {
    bubbleOutgoing: '#0A84FF',
    bubbleIncoming: '#2C2C2E',
    textOutgoing: '#FFFFFF',
    textIncoming: '#FFFFFF',
    background: '#000000'
  },
  green: {
    bubbleOutgoing: '#34C759',
    bubbleIncoming: '#E9E9EB',
    textOutgoing: '#FFFFFF',
    textIncoming: '#000000',
    background: '#FFFFFF'
  }
};

export default function ChatThemeScreen() {
  const { id } = useLocalSearchParams();
  const { clients, updateClient } = useClientStore();
  const client = clients.find(c => c.id === id);
  const theme = useTheme();
  
  const [selectedTheme, setSelectedTheme] = useState(client?.chat_theme || PRESET_THEMES.default);

  const handleSave = async () => {
    await updateClient(id, { chat_theme: selectedTheme });
    router.back();
  };

  const PreviewBubble = ({ isOutgoing }) => (
    <View style={[
      styles.previewBubble,
      {
        backgroundColor: isOutgoing ? selectedTheme.bubbleOutgoing : selectedTheme.bubbleIncoming,
        alignSelf: isOutgoing ? 'flex-end' : 'flex-start',
      }
    ]}>
      <Text style={{ color: isOutgoing ? selectedTheme.textOutgoing : selectedTheme.textIncoming }}>
        {isOutgoing ? 'Your message' : 'Their reply'}
      </Text>
    </View>
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: selectedTheme.background }]}>
      <Text style={styles.title}>Chat Theme for {client?.name}</Text>
      
      {/* Theme Preview */}
      <Surface style={styles.previewContainer}>
        <PreviewBubble isOutgoing={false} />
        <PreviewBubble isOutgoing={true} />
      </Surface>

      {/* Preset Themes */}
      <Text style={styles.sectionTitle}>Preset Themes</Text>
      <View style={styles.presetContainer}>
        {Object.entries(PRESET_THEMES).map(([name, themeColors]) => (
          <Button
            key={name}
            mode={selectedTheme === themeColors ? 'contained' : 'outlined'}
            onPress={() => setSelectedTheme(themeColors)}
            style={styles.presetButton}
          >
            {name.charAt(0).toUpperCase() + name.slice(1)}
          </Button>
        ))}
      </View>

      <Button 
        mode="contained" 
        onPress={handleSave} 
        style={styles.saveButton}
      >
        Save Theme
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 24,
    marginBottom: 16,
  },
  previewContainer: {
    padding: 16,
    borderRadius: 12,
    elevation: 4,
  },
  previewBubble: {
    padding: 12,
    borderRadius: 20,
    maxWidth: '80%',
    marginVertical: 4,
  },
  presetContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetButton: {
    marginRight: 8,
    marginBottom: 8,
  },
  saveButton: {
    marginTop: 24,
    marginBottom: 40,
  },
}); 