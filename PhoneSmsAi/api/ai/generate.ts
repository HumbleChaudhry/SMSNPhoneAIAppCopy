import { VercelRequest, VercelResponse } from '@vercel/node';
import { CloudAIService } from './cloudAI';
import { MessageType, PROMPT_TEMPLATES } from '../../src/services/ai/messageTypes';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const aiService = new CloudAIService();
  
  try {
    const reqBody = req.body;
    const { prompt, messageType, context, companyKnowledge } = reqBody;
    
    // Add safeguards for null or undefined context values
    const safeContext = context || {};
    
    // Ensure companyKnowledge exists
    const safeCompanyKnowledge = companyKnowledge || {
      about: '',
      services: [],
      policies: '',
      faqs: [],
      tone: 'professional'
    };
    
    // If messageType is provided, use template, otherwise use raw prompt
    let finalPrompt = prompt;
    if (messageType && safeContext) {
      const template = PROMPT_TEMPLATES[messageType as MessageType];
      if (!template) {
        throw new Error(`Invalid message type: ${messageType}`);
      }
      finalPrompt = template(safeContext);
    }

    console.log('🤖 AI Request:', { 
      messageType, 
      context: safeContext,
      finalPrompt: finalPrompt.substring(0, 100) + '...'
    });

    const response = await aiService.generateResponse(finalPrompt, {
      companyKnowledge: safeCompanyKnowledge,
      messageHistory: safeContext?.messageHistory || [],
      clientTone: safeContext?.clientTone || 'professional',
      // Add required fields with default values
      clientId: safeContext?.clientId || null,
      clientName: safeContext?.clientName || 'Unknown',
      companyId: safeContext?.companyId || '',
      companyName: safeContext?.companyName || '',
      companyPhone: safeContext?.companyPhone || '',
      companyEmail: safeContext?.companyEmail || '',
      companyAddress: safeContext?.companyAddress || '',
      businessHours: safeContext?.businessHours || {},
      serviceAreas: safeContext?.serviceAreas || [],
      timeOfDay: safeContext?.timeOfDay || 'day',
      lastMessage: safeContext?.lastMessage || '',
      fromCity: safeContext?.fromCity || 'Unknown',
      fromCountry: safeContext?.fromCountry || 'Unknown',
      fromNumber: safeContext?.fromNumber || '',
      toNumber: safeContext?.toNumber || ''
    });
    console.log('✅ AI Response:', { 
      response: response.response.substring(0, 100) + '...' 
    });

    return res.status(200).json({ response });
  } catch (error: any) {
    console.error('❌ AI Error:', error);
    return res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Failed to generate response',
      needsHuman: true 
    });
  }
} 