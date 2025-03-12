import React from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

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
    Alert.alert("Error", "No company selected");
    return false;
  }
  
  try {
    // Attempt to fetch company knowledge
    const { data: knowledgeData, error: knowledgeError } = await supabase
      .from('companies')
      .select('ai_knowledge')
      .eq('id', companyId)
      .single();
    
    const companyKnowledge = knowledgeData?.ai_knowledge;
    
    // If knowledge is missing or incomplete, show guidance popup
    if (!companyKnowledge || 
        !companyKnowledge.about || 
        !companyKnowledge.services) {
      
      // Show friendly guidance dialog
      Alert.alert(
        "Company Knowledge Missing",
        "To send AI-generated messages, you need to set up your company knowledge first. This helps the AI create personalized messages with accurate information about your business.",
        [
          {
            text: "Set Up Knowledge",
            onPress: () => router.push('/settings/ai-knowledge'),
          },
          {
            text: "Cancel",
            style: "cancel",
            onPress: onFailure
          }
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
      "Company Knowledge Error",
      "There was an error checking your company knowledge. Would you like to review your settings?",
      [
        {
          text: "Go to Settings",
          onPress: () => router.push('/settings/ai-knowledge'),
        },
        {
          text: "Cancel",
          style: "cancel",
          onPress: onFailure
        }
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