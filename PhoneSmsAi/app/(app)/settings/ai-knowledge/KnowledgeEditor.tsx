import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { TextInput, Button, List, IconButton, Text, SegmentedButtons } from 'react-native-paper';
import { CompanyKnowledge } from '../../../../src/types';

interface Props {
  knowledge: CompanyKnowledge;
  onChange: (knowledge: CompanyKnowledge) => void;
  onSave: () => void;
}

export function KnowledgeEditor({ knowledge, onChange, onSave }: Props) {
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  input: {
    marginBottom: 16,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  serviceInput: {
    flex: 1,
    marginRight: 8,
  },
  faqContainer: {
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 16,
  },
  saveButton: {
    margin: 16,
    backgroundColor: '#ff0000',
  },
}); 