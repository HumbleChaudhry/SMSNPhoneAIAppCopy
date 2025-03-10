import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { TextInput, Button, List, IconButton, Text, SegmentedButtons, Dialog, Portal, Divider, ActivityIndicator } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { supabase } from '../../../../lib/supabase';
import { useCompanyStore } from '../../../../src/stores/CompanyStore';
import { Company, CompanyKnowledge, CompanyMetrics } from '../../../../src/models';
import { EmbeddingService } from '../../../../src/services/embeddings';
import { useSettingsStore, AIKnowledge } from '../../../../src/stores/SettingsStore';

interface CompanyWithKnowledge extends Omit<Company, 'metrics'> {
  knowledge?: CompanyKnowledge;
  metrics?: Partial<CompanyMetrics>;
}

// KnowledgeEditor component
function KnowledgeEditor({ knowledge, onChange, onSave }: {
  knowledge: CompanyKnowledge;
  onChange: (knowledge: CompanyKnowledge) => void;
  onSave: () => void;
}) {
  const [expandedSection, setExpandedSection] = useState<string | undefined>();

  const addFAQ = () => {
    onChange({
      ...knowledge,
      faqs: [...(knowledge.faqs || []), { question: '', answer: '' }]
    });
  };

  const removeFAQ = (index: number) => {
    onChange({
      ...knowledge,
      faqs: (knowledge.faqs || []).filter((_, i) => i !== index)
    });
  };

  const updateFAQ = (index: number, field: 'question' | 'answer', value: string) => {
    onChange({
      ...knowledge,
      faqs: (knowledge.faqs || []).map((faq, i) => 
        i === index ? { ...faq, [field]: value } : faq
      )
    });
  };

  return (
    <ScrollView style={styles.container}>
      <List.AccordionGroup
        expandedId={expandedSection}
        onAccordionPress={(id: string | number) => setExpandedSection(
          id === expandedSection ? undefined : (id as string)
        )}
      >
        <List.Accordion title="About Company" id="about">
          <TextInput
            label="About"
            value={knowledge.about || ''}
            onChangeText={(text) => onChange({ ...knowledge, about: text })}
            multiline
            numberOfLines={4}
            style={styles.input}
            mode="outlined"
          />
        </List.Accordion>

        <List.Accordion title="Services" id="services">
          <TextInput
            label="Services"
            value={(knowledge.services || []).join('\n')}
            onChangeText={(text) => onChange({ ...knowledge, services: text.split('\n').filter(s => s.trim()) })}
            multiline
            numberOfLines={4}
            style={styles.input}
            mode="outlined"
          />
        </List.Accordion>

        <List.Accordion title="FAQs" id="faqs">
          {(knowledge.faqs || []).map((faq, index) => (
            <View key={index} style={styles.faqContainer}>
              <View style={{ flex: 1 }}>
                <TextInput
                  label="Question"
                  value={faq.question}
                  onChangeText={(text) => {
                    const newFaqs = [...(knowledge.faqs || [])];
                    newFaqs[index] = { ...faq, question: text };
                    onChange({ ...knowledge, faqs: newFaqs });
                  }}
                  style={styles.input}
                  mode="outlined"
                />
                <TextInput
                  label="Answer"
                  value={faq.answer}
                  onChangeText={(text) => {
                    const newFaqs = [...(knowledge.faqs || [])];
                    newFaqs[index] = { ...faq, answer: text };
                    onChange({ ...knowledge, faqs: newFaqs });
                  }}
                  style={styles.input}
                  mode="outlined"
                  multiline
                />
              </View>
              <IconButton
                icon="delete"
                onPress={() => removeFAQ(index)}
              />
            </View>
          ))}
          <Button onPress={addFAQ} mode="outlined" style={styles.button}>
            Add FAQ
          </Button>
        </List.Accordion>

        <List.Accordion 
          title="AI Settings" 
          id="settings"
          left={props => <List.Icon {...props} icon="cog" />}
        >
          <Text>AI Tone</Text>
          <SegmentedButtons
            value={knowledge.tone || 'professional'}
            onValueChange={(value) => 
              onChange({ ...knowledge, tone: value as CompanyKnowledge['tone'] })
            }
            buttons={[
              { value: 'professional', label: 'Professional' },
              { value: 'friendly', label: 'Friendly' },
              { value: 'casual', label: 'Casual' }
            ]}
          />
          
          <TextInput
            label="Custom Instructions"
            value={knowledge.customInstructions}
            onChangeText={(text) => onChange({ ...knowledge, customInstructions: text })}
            multiline
            numberOfLines={4}
            style={styles.input}
            placeholder="Add any specific instructions for the AI..."
          />
        </List.Accordion>
      </List.AccordionGroup>

      <Button mode="contained" onPress={onSave} style={styles.saveButton}>
        Save Changes
      </Button>
    </ScrollView>
  );
}

// Main screen component
export default function AIKnowledgeScreen() {
  const router = useRouter();
  const { settings, loading: settingsLoading, updateAIKnowledge } = useSettingsStore();
  const [knowledge, setKnowledge] = useState<AIKnowledge | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  
  // Load knowledge from settings store
  useEffect(() => {
    const loadKnowledge = async () => {
      try {
        if (!settings) {
          await useSettingsStore.getState().fetchSettings();
        }
        
        const storeSettings = useSettingsStore.getState().settings;
        if (storeSettings?.ai_knowledge) {
          setKnowledge(storeSettings.ai_knowledge);
        } else {
          // Set default structure if no knowledge exists
          setKnowledge({
            services: [],
            specialties: [],
            pricing: {},
            policies: [],
            faq: []
          });
        }
      } catch (err) {
        console.error('Error loading AI knowledge:', err);
        setError('Failed to load AI knowledge');
      } finally {
        setLoading(false);
      }
    };
    
    loadKnowledge();
  }, []);

  // Update service array
  const updateServices = (services: string[]) => {
    if (!knowledge) return;
    setKnowledge({...knowledge, services});
  };
  
  // Update specialties array
  const updateSpecialties = (specialties: string[]) => {
    if (!knowledge) return;
    setKnowledge({...knowledge, specialties});
  };
  
  // Update pricing object
  const updatePricing = (pricing: Record<string, string>) => {
    if (!knowledge) return;
    setKnowledge({...knowledge, pricing});
  };
  
  // Update policies array
  const updatePolicies = (policies: string[]) => {
    if (!knowledge) return;
    setKnowledge({...knowledge, policies});
  };
  
  // Update FAQ array
  const updateFAQ = (faq: {question: string, answer: string}[]) => {
    if (!knowledge) return;
    setKnowledge({...knowledge, faq});
  };

  // Save handler
  const handleSave = async () => {
    if (!knowledge) return;
    
    setSaving(true);
    setError('');
    
    try {
      await updateAIKnowledge(knowledge);
      router.back();
    } catch (err) {
      console.error('Error saving AI knowledge:', err);
      setError('Failed to save AI knowledge');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#ff0000" />
        <Text>Loading knowledge base...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left" 
          onPress={() => router.back()}
          iconColor="#ff0000"
        />
        <Text variant="headlineMedium">AI Knowledge Base</Text>
      </View>

      <View style={styles.content}>
        <List.Section>
          <List.Subheader>Services</List.Subheader>
          {/* Service input components here */}
        </List.Section>
        
        <Divider />
        
        <List.Section>
          <List.Subheader>Specialties</List.Subheader>
          {/* Specialty input components here */}
        </List.Section>
        
        <Divider />
        
        <List.Section>
          <List.Subheader>Pricing</List.Subheader>
          {/* Pricing input components here */}
        </List.Section>
        
        <Divider />
        
        <List.Section>
          <List.Subheader>Policies</List.Subheader>
          {/* Policy input components here */}
        </List.Section>
        
        <Divider />
        
        <List.Section>
          <List.Subheader>FAQ</List.Subheader>
          {/* FAQ input components here */}
        </List.Section>

        <Button
          mode="contained"
          onPress={handleSave}
          style={styles.saveButton}
          loading={saving}
          disabled={saving}
        >
          Save Knowledge Base
        </Button>
        
        {error && <Text style={styles.error}>{error}</Text>}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    elevation: 2,
  },
  content: {
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  saveButton: {
    marginTop: 24,
    backgroundColor: '#ff0000',
  },
  error: {
    color: 'red',
    marginTop: 16,
    textAlign: 'center',
  },
  input: {
    margin: 8,
  },
  button: {
    margin: 8,
  },
  faqContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 8,
  },
}); 