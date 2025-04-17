import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button, Surface, RadioButton, Divider } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';

export default function ThemeSettingsScreen() {
  const router = useRouter();
  const { themeMode, setThemeMode } = useTheme();

  const handleBack = () => {
    router.back();
  };

  return (
    <Surface style={styles.container}>
      <View style={styles.header}>
        <Button 
          icon="arrow-left" 
          mode="text" 
          onPress={handleBack}
          style={styles.backButton}
          textColor="#8F0B0B"
        >
          Back
        </Button>
        <Text variant="headlineMedium" style={styles.title}>Theme Settings</Text>
        <View style={{width: 50}} />
      </View>
      
      <ScrollView style={styles.scrollContainer}>
        <Text style={styles.sectionTitle}>Choose Theme</Text>
        <Text style={styles.sectionDescription}>Select your preferred app appearance</Text>
        
        <Surface style={styles.optionsContainer}>
          <RadioButton.Group 
            onValueChange={value => setThemeMode(value as 'light' | 'dark' | 'system')} 
            value={themeMode}
          >
            <View style={styles.radioItem}>
              <RadioButton value="light" color="#8F0B0B" />
              <View style={styles.radioContent}>
                <Text style={styles.radioLabel}>Light Mode</Text>
                <Text style={styles.radioDescription}>Standard light appearance</Text>
              </View>
            </View>
            
            <Divider style={styles.divider} />
            
            <View style={styles.radioItem}>
              <RadioButton value="dark" color="#8F0B0B" />
              <View style={styles.radioContent}>
                <Text style={styles.radioLabel}>Dark Mode</Text>
                <Text style={styles.radioDescription}>Darker appearance, easier on the eyes in low light</Text>
              </View>
            </View>
            
            <Divider style={styles.divider} />
            
            <View style={styles.radioItem}>
              <RadioButton value="system" color="#8F0B0B" />
              <View style={styles.radioContent}>
                <Text style={styles.radioLabel}>System Default</Text>
                <Text style={styles.radioDescription}>Follow your device's theme settings</Text>
              </View>
            </View>
          </RadioButton.Group>
        </Surface>
        
        <Text style={styles.note}>
          Changes are applied immediately and will be saved for future sessions.
        </Text>
      </ScrollView>
    </Surface>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  title: {
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  backButton: {
    marginLeft: -8,
  },
  scrollContainer: {
    flex: 1,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  optionsContainer: {
    borderRadius: 10,
    padding: 5,
    elevation: 2,
    marginBottom: 20,
  },
  radioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
  },
  radioContent: {
    flex: 1,
    marginLeft: 10,
  },
  radioLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  radioDescription: {
    fontSize: 14,
    color: '#666',
  },
  divider: {
    height: 1,
    marginHorizontal: 15,
  },
  note: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 20,
    textAlign: 'center',
  },
}); 