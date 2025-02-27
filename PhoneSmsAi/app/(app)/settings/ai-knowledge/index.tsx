import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { IconButton, Text, Portal, Dialog, Button } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { supabase } from '../../../../lib/supabase';
import { useCompanyStore } from '../../../../src/stores/CompanyStore';
import { KnowledgeEditor } from './KnowledgeEditor';
import { CompanyKnowledge } from '../../../../src/types';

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
}); 