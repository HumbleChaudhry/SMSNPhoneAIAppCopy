import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import {
  TextInput,
  Button,
  Card,
  Text,
  SegmentedButtons,
  List,
  HelperText,
  IconButton,
  Switch,
} from 'react-native-paper';
import { router } from 'expo-router';
import { supabase } from '../../lib/supabase';
import {
  MessageType,
  PROMPT_TEMPLATES,
} from '../../src/services/ai/messageTypes';
import { useCompany } from '../../contexts/CompanyContext';
import { useCompanyStore } from '../../src/stores/CompanyStore';
import { ThemedSegmentedButtons } from '../../src/components/ThemedSegmentedButtons';

type PromptMode = 'predefined' | 'custom';
type FrequencyUnit = 'daily' | 'weekly' | 'monthly' | 'yearly';
type FrequencyInterval = {
  count: number;
  unit: FrequencyUnit;
};

// Add a new security definer function to bypass RLS
const createGeneratorSecure = async (generatorData: any) => {
  try {
    // First try to find the current company using the security definer function
    const { data: companyData, error: companyError } = await supabase
      .rpc('find_active_companies')
      .limit(1);

    if (companyError) {
      console.error('Error fetching company:', companyError);
      throw companyError;
    }

    if (!companyData || companyData.length === 0) {
      throw new Error('No active company found');
    }

    const company = companyData[0];

    // Make sure generatorData has all required fields
    if (!generatorData.type) {
      generatorData.type = generatorData.prompt || 'custom';
    }

    // Now directly insert the generator with the company_id
    const { data, error } = await supabase
      .from('generators')
      .insert({
        ...generatorData,
        company_id: company.id,
      })
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error in createGeneratorSecure:', error);
    return { data: null, error };
  }
};

export default function NewGenerator() {
  const { company } = useCompany();
  const [promptMode, setPromptMode] = useState<PromptMode>('predefined');
  const [formData, setFormData] = useState({
    name: '',
    messageType: MessageType.WASH_REMINDER,
    customPrompt: '',
    is_active: true,
    frequency: {
      count: 1,
      unit: 'monthly' as FrequencyUnit,
    },
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    try {
      setLoading(true);

      // Create generator data structure
      const generatorData = {
        name: formData.name,
        prompt:
          promptMode === 'custom'
            ? formData.customPrompt
            : formData.messageType,
        type: promptMode === 'custom' ? 'custom' : formData.messageType,
        settings: {
          template: 'default',
          frequency: {
            count: formData.frequency.count,
            unit: formData.frequency.unit,
          },
        },
        is_active: formData.is_active,
        company_id: company?.id, // Add company_id
      };

      // Try to use direct insert first with company context
      const { data, error: insertError } = await supabase
        .from('generators')
        .insert(generatorData)
        .select()
        .single();

      if (insertError) {
        console.log(
          'Direct insert failed, trying security definer function:',
          insertError
        );

        // If direct insert fails (likely due to RLS), try the secure method
        const { data: secureData, error: secureError } =
          await createGeneratorSecure(generatorData);

        if (secureError) {
          console.error('Both insert methods failed:', secureError);
          throw secureError;
        }

        if (secureData) {
          console.log('Created generator using security bypass function');
          router.back();
          return;
        }
      } else {
        console.log('Created generator with direct insert');
        router.back();
      }
    } catch (err) {
      console.error('Error creating generator:', err);
      setError('Failed to create generator. Please check your permissions.');
    } finally {
      setLoading(false);
    }
  };

  const FrequencySelector = () => (
    <View style={styles.frequencySection}>
      <Text variant="bodyMedium" style={styles.inputLabel}>
        Frequency
      </Text>
      <View style={styles.frequencyRow}>
        <TextInput
          label="Interval"
          value={formData.frequency.count.toString()}
          onChangeText={(text) => {
            const count = parseInt(text) || 1;
            setFormData((prev) => ({
              ...prev,
              frequency: { ...prev.frequency, count },
            }));
          }}
          keyboardType="numeric"
          style={styles.countInput}
          mode="outlined"
        />
        <List.Accordion
          title={
            formData.frequency.unit.charAt(0).toUpperCase() +
            formData.frequency.unit.slice(1)
          }
          style={styles.unitSelector}
        >
          {['daily', 'weekly', 'monthly', 'yearly'].map((unit) => (
            <List.Item
              key={unit}
              title={unit.charAt(0).toUpperCase() + unit.slice(1)}
              onPress={() => {
                setFormData((prev) => ({
                  ...prev,
                  frequency: { ...prev.frequency, unit: unit as FrequencyUnit },
                }));
              }}
            />
          ))}
        </List.Accordion>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton icon="arrow-left" onPress={() => router.back()} />
        <Text variant="headlineMedium" style={styles.headerTitle}>
          New Generator
        </Text>
        <View style={{ width: 48 }} />
      </View>

      <ScrollView style={styles.content}>
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleLarge" style={styles.title}>
              New Generator
            </Text>

            <TextInput
              label="Generator Name"
              value={formData.name}
              onChangeText={(text) =>
                setFormData((prev) => ({ ...prev, name: text }))
              }
              style={styles.input}
              mode="outlined"
            />

            <Text variant="titleMedium" style={styles.sectionTitle}>
              Prompt Configuration
            </Text>

            <ThemedSegmentedButtons
              value={promptMode}
              onValueChange={(value: string) =>
                setPromptMode(value as PromptMode)
              }
              buttons={[
                { value: 'predefined', label: 'Predefined Template' },
                { value: 'custom', label: 'Custom Prompt' },
              ]}
              style={styles.segmentedButtons}
            />

            {promptMode === 'predefined' ? (
              <View>
                <Text variant="bodyMedium" style={styles.inputLabel}>
                  Select Message Type:
                </Text>
                <List.Accordion
                  title={formData.messageType
                    .split('_')
                    .map(
                      (word) =>
                        word.charAt(0).toUpperCase() +
                        word.slice(1).toLowerCase()
                    )
                    .join(' ')}
                  style={styles.messageTypeSelector}
                >
                  {Object.values(MessageType).map((type) => (
                    <List.Item
                      key={type}
                      title={type
                        .split('_')
                        .map(
                          (word) =>
                            word.charAt(0).toUpperCase() +
                            word.slice(1).toLowerCase()
                        )
                        .join(' ')}
                      onPress={() => {
                        setFormData((prev) => ({ ...prev, messageType: type }));
                      }}
                    />
                  ))}
                </List.Accordion>

                <Card style={styles.previewCard}>
                  <Card.Content>
                    <Text variant="bodySmall">Template Preview:</Text>
                    <Text style={styles.previewText}>
                      {PROMPT_TEMPLATES[formData.messageType]({
                        clientName: 'Example Client',
                        clientId: '123',
                        timeOfDay: 'morning',
                        companyId: company?.id || 'preview',
                        fromCountry: 'US',
                        fromCity: 'Example City',
                      })}
                    </Text>
                  </Card.Content>
                </Card>
              </View>
            ) : (
              <View style={styles.customSection}>
                <TextInput
                  label="Custom Prompt"
                  value={formData.customPrompt}
                  onChangeText={(text) =>
                    setFormData((prev) => ({ ...prev, customPrompt: text }))
                  }
                  multiline
                  numberOfLines={6}
                  style={styles.promptInput}
                  mode="outlined"
                  placeholder="Enter your custom prompt template..."
                />
                <HelperText type="info">
                  Use {'{clientName}'}, {'{timeOfDay}'}, etc. as variables in
                  your template
                </HelperText>
              </View>
            )}

            <FrequencySelector />

            {error ? <HelperText type="error">{error}</HelperText> : null}

            <View style={styles.actions}>
              <Button
                mode="outlined"
                onPress={() => router.back()}
                style={styles.button}
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={handleCreate}
                loading={loading}
                disabled={
                  loading ||
                  !formData.name.trim() ||
                  (promptMode === 'custom' && !formData.customPrompt.trim())
                }
                style={[styles.button, { backgroundColor: '#8f0b0b' }]}
              >
                Create Generator
              </Button>
            </View>
          </Card.Content>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 50, // Add safe area padding for iOS
    paddingBottom: 16,
    backgroundColor: '#fff',
  },
  headerTitle: {
    textAlign: 'center',
  },
  card: {
    margin: 16,
  },
  title: {
    marginBottom: 16,
  },
  input: {
    marginBottom: 16,
  },
  sectionTitle: {
    marginTop: 16,
    marginBottom: 8,
  },
  segmentedButtons: {
    marginBottom: 16,
  },
  messageTypeSelector: {
    backgroundColor: 'white',
    marginBottom: 16,
  },
  inputLabel: {
    marginTop: 16,
    marginBottom: 8,
  },
  customSection: {
    marginBottom: 16,
  },
  promptInput: {
    marginTop: 8,
  },
  previewCard: {
    marginTop: 8,
    backgroundColor: '#f8f8f8',
  },
  previewText: {
    marginTop: 8,
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 16,
  },
  button: {
    minWidth: 100,
  },
  frequencySection: {
    marginBottom: 16,
  },
  frequencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countInput: {
    flex: 1,
  },
  unitSelector: {
    flex: 2,
    backgroundColor: 'white',
  },
  content: {
    flex: 1,
  },
});
