import { VercelRequest, VercelResponse } from '@vercel/node';
import { CloudAIService } from './cloudAI';
import { MessageType, PROMPT_TEMPLATES } from '../../src/services/ai/messageTypes';
import { createClient } from '@supabase/supabase-js';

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

    // If there's a companyId but no company data, try to fetch it using the security definer function
    if (safeContext?.companyId && (!safeContext.companyName || !safeContext.companyEmail)) {
      try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
        
        if (supabaseUrl && supabaseKey) {
          const supabase = createClient(supabaseUrl, supabaseKey);
          
          // Use the security definer function to bypass RLS
          const { data: companyData, error: functionError } = await supabase
            .rpc('find_company_by_id', { company_id_param: safeContext.companyId })
            .single();
          
          if (companyData && !functionError) {
            console.log('✅ Found company using security definer function in generator');
            // Update context with company data
            const company = companyData as Record<string, any>;
            safeContext.companyName = company.name || safeContext.companyName;
            safeContext.companyEmail = company.email || safeContext.companyEmail;
            safeContext.companyPhone = company.phone || safeContext.companyPhone;
            safeContext.companyAddress = company.address || safeContext.companyAddress;
            // Add any other relevant company data
          } else {
            console.error('Error fetching company with function in generator:', functionError);
          }
        }
      } catch (error) {
        console.error('Failed to fetch company data:', error);
      }
    }

    console.log('🤖 AI Request:', { 
      messageType, 
      context: safeContext,
      finalPrompt: finalPrompt.substring(0, 100) + '...'
    });

    // Log if this appears to be a generator/reminder context
    const isGeneratorOrReminder = 
      finalPrompt.toLowerCase().includes('wash reminder') || 
      finalPrompt.toLowerCase().includes('car wash reminder') ||
      finalPrompt.toLowerCase().includes('reminder sms') ||
      messageType === MessageType.WASH_REMINDER ||
      messageType === MessageType.SERVICE_REMINDER ||
      messageType === MessageType.FOLLOW_UP;
    
    if (isGeneratorOrReminder) {
      console.log('✅ Detected generator/reminder context - using optimized processing');
    }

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