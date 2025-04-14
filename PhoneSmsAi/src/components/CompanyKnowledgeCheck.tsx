import React from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { CompanyKnowledge } from '../models';

interface CompanyKnowledgeCheckProps {
  companyId: string | undefined;
  onSuccess: () => Promise<void>;
  onFailure?: () => void;
}

export const checkCompanyKnowledge = async (
  companyId: string | undefined,
  router: any,
  onSuccess: () => Promise<void>,
  onFailure?: () => void
): Promise<boolean> => {
  if (!companyId) {
    Alert.alert('Error', 'No company selected');
    return false;
  }

  try {
    // Attempt to fetch company knowledge
    const { data: knowledgeData, error: knowledgeError } = await supabase
      .from('companies')
      .select('knowledge')
      .eq('id', companyId)
      .single();

    const companyKnowledge = knowledgeData?.knowledge;

    // Use validateCompanyKnowledge function
    if (!validateCompanyKnowledge(companyKnowledge)) {
      // Show friendly guidance dialog
      Alert.alert(
        'Company Knowledge Missing',
        'To send AI-generated messages, you need to set up your company knowledge first. This helps the AI create personalized messages with accurate information about your business.',
        [
          {
            text: 'Set Up Knowledge',
            onPress: () => router.push('/settings/ai-knowledge'),
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: onFailure,
          },
        ]
      );
      return false;
    }

    // Knowledge exists, proceed with the operation
    await onSuccess();
    return true;
  } catch (err) {
    console.log('Error checking company knowledge:', err);

    // Show error alert with option to go to settings
    Alert.alert(
      'Company Knowledge Error',
      'There was an error checking your company knowledge. Would you like to review your settings?',
      [
        {
          text: 'Go to Settings',
          onPress: () => router.push('/settings/ai-knowledge'),
        },
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: onFailure,
        },
      ]
    );
    return false;
  }
};

// React hook version for components
export const useCompanyKnowledgeCheck = () => {
  const router = useRouter();

  return async (
    companyId: string | undefined,
    onSuccess: () => Promise<void>,
    onFailure?: () => void
  ) => {
    return checkCompanyKnowledge(companyId, router, onSuccess, onFailure);
  };
};

// Make validation more flexible - only require about field
const validateCompanyKnowledge = (knowledge?: CompanyKnowledge) => {
  if (!knowledge) return false;

  // Just check if about exists - we'll consider this the minimum requirement
  const hasRequiredFields = !!knowledge.about;

  console.log('Knowledge validation result:', hasRequiredFields, knowledge);
  console.log(
    'Services present:',
    Array.isArray(knowledge.services)
      ? knowledge.services.length > 0
      : !!knowledge.services
  );

  return hasRequiredFields;
};
