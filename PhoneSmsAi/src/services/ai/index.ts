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
        clientIds: context.clientId ? [context.clientId] : []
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

export async function generateAIResponse(
  message: string, 
  messageType: MessageType, 
  context: MessageContext
): Promise<string> {
  try {
    // Fix the tone property access in fallback object
    const tone = context.companyKnowledge?.tone || 'professional';

    // Create a clean copy of the context with all required fields
    const safeContext = {
      clientId: context.clientId || '',
      clientName: context.clientName || '',
      companyId: context.companyId || '',
      companyName: context.companyName || '',
      companyPhone: context.companyPhone || '',
      companyEmail: context.companyEmail || '',
      companyAddress: context.companyAddress || '',
      companyKnowledge: context.companyKnowledge || {
        about: '',
        services: [],
        policies: '',
        faqs: [],
        tone: tone  // Use the pre-extracted tone value
      },
      lastMessage: context.lastMessage || undefined,
      messageHistory: context.messageHistory || [],
      timeOfDay: context.timeOfDay || 'morning',
      fromCity: context.fromCity || 'Unknown',
      fromCountry: context.fromCountry || 'Unknown',
      fromNumber: context.fromNumber || '',
      toNumber: context.toNumber || '',
      businessHours: context.businessHours || {},
      serviceAreas: context.serviceAreas || [],
      carDetails: context.carDetails || {}
    } as MessageContext;
    
    // Format the template using the safe context
    const enhancedPrompt = `
      Company Context:
      ${safeContext.companyKnowledge?.about || 'No company info available'}
      Services: ${safeContext.companyKnowledge?.services?.join(', ') || 'No services listed'}
      Policies: ${safeContext.companyKnowledge?.policies || 'No policies set'}
      
      Message Context:
      ${PROMPT_TEMPLATES[messageType](safeContext)}
      
      Additional Requirements:
      - Use company knowledge to personalize responses
      - Stay consistent with company policies
      - Use company terminology
    `;

    console.log('Enhanced Prompt:', enhancedPrompt);
    
    // Send both the prompt and the full context to the API
    const response = await fetch(`${API_URL}/api/ai/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: enhancedPrompt,
        context: safeContext,
        messageType,
        companyKnowledge: safeContext.companyKnowledge
      }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`API error: ${error.error || response.status}`);
    }

    const data = await response.json();
    console.log('API Response:', data);

    return data.response?.response || data.response;
  } catch (error) {
    console.error('Error in AI response generation:', error);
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