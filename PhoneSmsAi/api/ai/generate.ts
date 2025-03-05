import { CloudAIService } from './cloudAI';
import { MessageType, PROMPT_TEMPLATES } from '../../src/services/ai/messageTypes';

export const config = {
  runtime: 'edge',
};

export default async function handler(req: Request) {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const aiService = new CloudAIService();
  
  try {
    const { prompt, messageType, context, companyKnowledge } = await req.json();
    
    // If messageType is provided, use template, otherwise use raw prompt
    let finalPrompt = prompt;
    if (messageType && context) {
      const template = PROMPT_TEMPLATES[messageType as MessageType];
      if (!template) {
        throw new Error(`Invalid message type: ${messageType}`);
      }
      finalPrompt = template(context);
    }

    console.log('🤖 AI Request:', { 
      messageType, 
      context,
      finalPrompt: finalPrompt.substring(0, 100) + '...'
    });

    const response = await aiService.generateResponse(finalPrompt, companyKnowledge);
    console.log('✅ AI Response:', { 
      response: response.response.substring(0, 100) + '...' 
    });

    return new Response(JSON.stringify({ response }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('❌ AI Error:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Failed to generate response',
      needsHuman: true 
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
} 