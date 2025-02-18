import { EXPO_PUBLIC_API_URL } from '@env';
import { MessageType, MessageContext, PROMPT_TEMPLATES } from './messageTypes';
import { messageService } from '../message.service';
import { CloudAIService } from '../../../api/ai/cloudAI';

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
    
    if (messageType && context) {
      // Add uniqueness requirements to the template
      const baseTemplate = PROMPT_TEMPLATES[messageType](context);
      const template = `${baseTemplate}
      
      Additional requirements:
      - Use different greetings each time (mix up Hi/Hey/Hello/Good ${context.timeOfDay})
      - Use different emoji combinations
      - Vary the message structure
      - Make each message completely unique
      - Do not repeat previous messages`;

      console.log('Generated template:', template);

      const response = await fetch(`${API_URL}/api/ai/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: template,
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
    }

    return prompt;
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