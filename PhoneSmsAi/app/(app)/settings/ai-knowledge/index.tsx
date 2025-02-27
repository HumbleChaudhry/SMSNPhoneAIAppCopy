import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { TextInput, Button, List, IconButton, Text, SegmentedButtons, Dialog, Portal } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { supabase } from '../../../../lib/supabase';
import { useCompanyStore } from '../../../../src/stores/CompanyStore';
import { CompanyKnowledge } from '../../../../src/types';

// KnowledgeEditor component
function KnowledgeEditor({ knowledge, onChange, onSave }: {
  knowledge: CompanyKnowledge;
  onChange: (knowledge: CompanyKnowledge) => void;
  onSave: () => void;
}) {
  const [expandedSection, setExpandedSection] = useState<string | false>(false);

  const addFAQ = () => {
    onChange({
      ...knowledge,
      faqs: [...knowledge.faqs, { question: '', answer: '' }]
    });
  };

  const removeFAQ = (index: number) => {
    onChange({
      ...knowledge,
      faqs: knowledge.faqs.filter((_, i) => i !== index)
    });
  };

  const updateFAQ = (index: number, field: 'question' | 'answer', value: string) => {
    onChange({
      ...knowledge,
      faqs: knowledge.faqs.map((faq, i) => 
        i === index ? { ...faq, [field]: value } : faq
      )
    });
  };

  return (
    <ScrollView style={styles.container}>
      <List.AccordionGroup
        expandedId={expandedSection}
        onAccordionPress={setExpandedSection}
      >
        <List.Accordion 
          title="About Company" 
          id="about"
          left={props => <List.Icon {...props} icon="information" />}
        >
          <TextInput
            label="Company Description"
            value={knowledge.about}
            onChangeText={(text) => onChange({ ...knowledge, about: text })}
            multiline
            numberOfLines={4}
            style={styles.input}
          />
        </List.Accordion>

        <List.Accordion 
          title="Services" 
          id="services"
          left={props => <List.Icon {...props} icon="tools" />}
        >
          {knowledge.services.map((service, index) => (
            <View key={index} style={styles.serviceRow}>
              <TextInput
                value={service}
                onChangeText={(text) => {
                  const newServices = [...knowledge.services];
                  newServices[index] = text;
                  onChange({ ...knowledge, services: newServices });
                }}
                style={styles.serviceInput}
              />
              <IconButton 
                icon="delete" 
                onPress={() => {
                  onChange({
                    ...knowledge,
                    services: knowledge.services.filter((_, i) => i !== index)
                  });
                }}
              />
            </View>
          ))}
          <Button 
            icon="plus" 
            onPress={() => onChange({ 
              ...knowledge, 
              services: [...knowledge.services, ''] 
            })}
          >
            Add Service
          </Button>
        </List.Accordion>

        <List.Accordion 
          title="FAQs" 
          id="faqs"
          left={props => <List.Icon {...props} icon="frequently-asked-questions" />}
        >
          {knowledge.faqs.map((faq, index) => (
            <View key={index} style={styles.faqContainer}>
              <TextInput
                label="Question"
                value={faq.question}
                onChangeText={(text) => updateFAQ(index, 'question', text)}
                style={styles.input}
              />
              <TextInput
                label="Answer"
                value={faq.answer}
                onChangeText={(text) => updateFAQ(index, 'answer', text)}
                multiline
                numberOfLines={3}
                style={styles.input}
              />
              <IconButton 
                icon="delete" 
                onPress={() => removeFAQ(index)}
              />
            </View>
          ))}
          <Button icon="plus" onPress={addFAQ}>Add FAQ</Button>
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

      <Button 
        mode="contained" 
        onPress={onSave}
        style={styles.saveButton}
      >
        Save Knowledge Base
      </Button>
    </ScrollView>
  );
}

// Main screen component
export default function AIKnowledgeScreen() {
  const router = useRouter();
  const { company, setCompany } = useCompanyStore();
  const [knowledge, setKnowledge] = useState<CompanyKnowledge>(
    company?.knowledge || {
      about: '',
      services: [],
      faqs: [],
      policies: '',
      tone: 'professional'
    }
  );
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('companies')
        .update({
          knowledge
        })
        .eq('id', company?.id);

      if (error) throw error;

      // Update local state
      setCompany({
        ...company!,
        knowledge
      });
      
      setShowSuccess(true);
    } catch (err) {
      console.error('Error saving knowledge:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left" 
          onPress={() => router.back()}
          iconColor="#ff0000"
        />
        <Text variant="headlineMedium">AI Knowledge Base</Text>
      </View>

      <KnowledgeEditor 
        knowledge={knowledge}
        onChange={setKnowledge}
        onSave={handleSave}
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
    margin: 16,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceInput: {
    flex: 1,
  },
  faqContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  saveButton: {
    margin: 16,
  },
}); 