import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { TextInput, Button, List, IconButton, Text, SegmentedButtons, Dialog, Portal } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { supabase } from '../../../lib/supabase';
import { useCompanyStore } from '../../../src/stores/CompanyStore';
import { Company, CompanyKnowledge, CompanyMetrics } from '../../../src/models';
import { EmbeddingService } from '../../../src/services/embeddings';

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

      {knowledge.services?.length === 0 && (
        <Text style={styles.warningText}>
          Adding services will improve AI responses. We recommend adding at least one service.
        </Text>
      )}
    </ScrollView>
  );
}

// Main screen component
export default function AIKnowledgeScreen() {
  const router = useRouter();
  const { company, updateCompany, lastUpdated } = useCompanyStore();
  const companyData = (company as unknown) as CompanyWithKnowledge;
  const [knowledge, setKnowledge] = useState<CompanyKnowledge>({
    about: companyData?.knowledge?.about || '',
    services: companyData?.knowledge?.services || [],
    faqs: companyData?.knowledge?.faqs || [],
    policies: companyData?.knowledge?.policies || '',
    tone: companyData?.knowledge?.tone || 'professional'
  });
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    fetchCompanyKnowledge();
  }, [company?.id, lastUpdated]);

  const fetchCompanyKnowledge = async () => {
    if (!company?.id) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('companies')
        .select('knowledge')
        .eq('id', company.id)
        .single();
        
      if (error) throw error;
      
      // Initialize knowledge state with the data from the database
      if (data && data.knowledge) {
        setKnowledge(data.knowledge);
      } else {
        // Initialize with empty structure if no data
        setKnowledge({
          about: '',
          services: [],
          policies: '',
          faqs: [],
          pricing: ''
        });
      }
    } catch (err) {
      console.error('Error fetching company knowledge:', err);
    } finally {
      setLoading(false);
    }
  };

  const saveKnowledge = async () => {
    setLoading(true);
    try {
      if (!companyData) return;

      await updateCompany(companyData.id, {
        knowledge,
        status: companyData.status
      } as unknown as Partial<Company>);
      
      // Store all company knowledge
      const embeddingService = new EmbeddingService();
      await embeddingService.storeCompanyKnowledge(companyData.id, {
        ...companyData,
        metrics: companyData.metrics as CompanyMetrics,
        knowledge
      } as Company);
      
      setShowSuccess(true);
    } catch (err) {
      console.error('Error saving knowledge:', err);
      setShowError(true);
    }
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left" 
          onPress={() => router.back()}
          iconColor="#8f0b0b"
        />
        <Text variant="headlineMedium">AI Knowledge Base</Text>
      </View>

      <KnowledgeEditor 
        knowledge={knowledge}
        onChange={setKnowledge}
        onSave={saveKnowledge}
      />

      <Portal>
        <Dialog visible={showSuccess} onDismiss={() => setShowSuccess(false)}>
          <Dialog.Title>Success</Dialog.Title>
          <Dialog.Content>
            <Text>AI Knowledge Base updated successfully!</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowSuccess(false)}>OK</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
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
  saveButton: {
    margin: 16,
  },
  warningText: {
    margin: 16,
    color: 'red',
    textAlign: 'center',
  },
}); 