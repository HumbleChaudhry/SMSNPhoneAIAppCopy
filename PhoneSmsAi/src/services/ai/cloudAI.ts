import { CompanyKnowledge } from '../../types';
import { MessageContext } from './messageTypes';

export class CloudAIService {
  private readonly API_URL = process.env.EXPO_PUBLIC_API_URL;

  async generateResponse(prompt: string, context: MessageContext) {
    try {
      const response = await fetch(`${this.API_URL}/api/ai/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt,
          context,
          companyKnowledge: context.companyKnowledge
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      return data.response;
    } catch (error) {
      console.error('AI Service Error:', error);
      throw error;
    }
  }

  async analyzeIntent(message: string, context: MessageContext) {
    try {
      const response = await fetch(`${this.API_URL}/api/ai/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          context,
          companyKnowledge: context.companyKnowledge
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      return {
        intent: data.intent,
        confidence: data.confidence,
        needsHuman: data.needsHuman,
        response: data.response
      };
    } catch (error) {
      console.error('AI Analysis Error:', error);
      throw error;
    }
  }
} 