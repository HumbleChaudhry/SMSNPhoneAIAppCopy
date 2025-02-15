import { EXPO_PUBLIC_API_URL } from '@env';
import { MessageType, MessageContext } from './messageTypes';
import { messageService } from '../message.service';

const API_URL = EXPO_PUBLIC_API_URL || 'https://phone-sms-ai.vercel.app';

export { MessageType } from './messageTypes';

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

export async function generateAIResponse(
  prompt: string,
  messageType?: MessageType,
  context?: MessageContext
) {
  try {
    const response = await fetch(`${API_URL}/api/ai/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        messageType,
        context,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to generate AI response');
    }

    const data = await response.json();
    return data.response;
  } catch (error) {
    console.error('Error generating AI response:', error);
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