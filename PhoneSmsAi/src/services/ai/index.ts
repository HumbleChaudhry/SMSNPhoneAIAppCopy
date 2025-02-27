import { EXPO_PUBLIC_API_URL } from '@env';
import { MessageType, MessageContext, PROMPT_TEMPLATES } from './messageTypes';
import { messageService } from '../message.service';
import { CloudAIService } from '../../../api/ai/cloudAI';
import { supabase } from '../../../lib/supabase';

const API_URL = EXPO_PUBLIC_API_URL || 'https://phone-sms-ai.vercel.app';

export { MessageType, MessageContext } from './messageTypes';

export async function handleIncomingMessage(message: string, context: MessageContext) {
  try {
    // Analyze message intent
    const analysis = await fetch(`${API_URL}/api/ai/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, context }),
    });

    const { intent, response } = await analysis.json();

    // If AI can handle it, send response
    if (intent !== 'needs_human') {
      await messageService.sendMessage({
        content: response,
        clientIds: [context.clientId],
      });
      return { handled: true, response };
    }

    // Otherwise, flag for human attention
    return { handled: false, reason: 'Needs human attention' };
  } catch (error) {
    console.error('Error handling message:', error);
    return { handled: false, reason: 'Error processing message' };
  }
}

export async function scheduleFollowUp(clientId: string, type: MessageType) {
  // TODO: Implement follow-up scheduling logic
}

export async function generateAIResponse(prompt: string, messageType: MessageType, context: MessageContext) {
  try {
    console.log('generateAIResponse called with:', { prompt, messageType, context });
    
    // Fetch company knowledge
    const { data: companyData } = await supabase
      .from('companies')
      .select('knowledge')
      .eq('id', context.companyId)
      .single();

    // Add null check
    const enhancedPrompt = `
      Company Context:
      ${companyData?.knowledge?.about || 'No company info available'}
      Services: ${companyData?.knowledge?.services?.join(', ') || 'No services listed'}
      Policies: ${companyData?.knowledge?.policies || 'No policies set'}
      
      Message Context:
      ${PROMPT_TEMPLATES[messageType](context)}
      
      Additional Requirements:
      - Use company knowledge to personalize responses
      - Stay consistent with company policies
      - Use company terminology
    `;

    console.log('Generated template:', enhancedPrompt);

    const response = await fetch(`${API_URL}/api/ai/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: enhancedPrompt,
        temperature: 0.9, // Increase randomness
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`API error: ${error.error || response.status}`);
    }

    const data = await response.json();
    console.log('API Response:', data);

    return data.response;
  } catch (error) {
    console.error('Message Generation Error:', error);
    throw error;
  }
}

export async function handleClientResponse(message: string, context: MessageContext) {
  // This function will analyze client responses and determine appropriate actions
  try {
    const response = await fetch(`${API_URL}/api/ai/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        context,
      }),
    });

    const analysis = await response.json();
    return analysis;
  } catch (error) {
    console.error('Error analyzing client response:', error);
    throw error;
  }
} 