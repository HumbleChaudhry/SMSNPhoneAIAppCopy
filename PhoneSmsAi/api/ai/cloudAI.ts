import { CompanyKnowledge } from '../src/types';
import { MessageContext } from '../../src/services/ai/messageTypes';
import { supabase } from '../../lib/supabase-api';
import twilio from 'twilio';
import mcpServer, { toolHandlers } from '../mcp/server';
import { z } from 'zod';
import { getTimezoneForLocation, convertToUTC } from "../../src/utils/countries";

interface CompanyContext {
  companySettings: any;
  services: Array<{
    name: string;
    description: string;
    duration: number;
    price: number;
  }>;
  availability: {
    existingMeetings: Array<{
      date: string;
      time: string;
      service: string;
      duration: number;
    }>;
    unavailableDates: string[];
    businessHours: {
      [key: string]: {
        open: string;
        close: string;
        is_closed: boolean;
      };
    };
  };
  relevantKnowledge?: any[];
}


interface AIResponse {
  response: string;
  intent?: 'scheduling' | 'needs_human' | 'auto';
  messageType?: 'normal' | 'error';
  newTone?: string;
}

interface MessageHistoryItem {
  direction: 'inbound' | 'outbound';
  body: string;
}

interface McpContent {
  type: "text" | "image" | "resource";
  text?: string;
  data?: string;
  mimeType?: string;
  resource?: {
    text: string;
    uri: string;
    mimeType?: string;
  };
}

interface McpResponse {
  content: McpContent[];
  isError?: boolean;
}

interface MeetingType {
  id: string;
  name: string;
  duration: number;
  color: string;
  description?: string;
}

interface McpResources {
  getMeetingTypes: {
    handler: (params: { companyId: string }) => Promise<MeetingType[]>;
  };
  checkAvailability: {
    handler: (params: { companyId: string; meetingTime: string; duration?: number }) => Promise<{ available: boolean }>;
  };
  createMeeting: {
    handler: (params: {
      companyId: string;
      clientId: string;
      meetingTypeId: string;
      meetingTime: string;
      title: string;
      duration?: number;
      isVirtual?: boolean;
      notes?: string;
    }) => Promise<any>;
  };
}
// Enhanced booking confirmation detection with service recognition
interface BookingConfirmation {
  isConfirming: boolean;
  requestedService?: string;
  previousTime?: string;
  previousDate?: string;
}


export class CloudAIService {
  private huggingfaceApiKey: string;
  private supabaseUrl: string;
  private supabaseKey: string;
  private cohereApiKey: string;
  private replicateApiToken: string;

  constructor() {
    this.huggingfaceApiKey = process.env.EXPO_PUBLIC_HUGGINGFACE_API_KEY!;
    if (!this.huggingfaceApiKey) {
      throw new Error('EXPO_PUBLIC_HUGGINGFACE_API_KEY is not set');
    }
    this.supabaseUrl = process.env.SUPABASE_URL!;
    this.supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    this.cohereApiKey = process.env.COHERE_API_KEY!;
    this.replicateApiToken = process.env.REPLICATE_API_TOKEN!;
  }

  private isValidMessage(text: string): boolean {
    // Count emojis (must be exactly 2)
    const emojiCount = (text.match(/[\u{1F300}-\u{1F9FF}]/gu) || []).length;
    if (emojiCount !== 2) {
      console.log('❌ Wrong number of emojis:', emojiCount);
      return false;
    }

    // Must contain "10% off"
    if (!text.includes('10% off')) {
      console.log('❌ Missing 10% off mention');
      return false;
    }

    // Must be under 120 chars
    if (text.length > 120) {
      console.log('❌ Message too long:', text.length);
      return false;
    }

    return true;
  }

  private detectBookingConfirmation(prompt: string, context: MessageContext): BookingConfirmation {
    // Check last few messages for context
    const recentMessages = context.messageHistory?.slice(-3) || [];
    
    // Find the last time we offered an available slot
    const lastAvailabilityMessage = recentMessages.find(m => 
      m.direction === 'outbound' && 
      (
        m.body.toLowerCase().includes('available') ||
        m.body.toLowerCase().includes('got that spot') ||
        m.body.toLowerCase().includes('have that spot')
      )
    );

    // Extract time and date from last availability message
    let previousTime: string | undefined, previousDate: string | undefined;
    if (lastAvailabilityMessage) {
      const timeMatch = lastAvailabilityMessage.body.match(/(\d{1,2})(?::\d{2})?\s*(?:am|pm)/i);
      previousTime = timeMatch ? timeMatch[0].toLowerCase() : undefined;
      
      if (lastAvailabilityMessage.body.toLowerCase().includes('tomorrow')) {
        previousDate = 'tomorrow';
      } else if (lastAvailabilityMessage.body.toLowerCase().includes('today')) {
        previousDate = 'today';
      } else {
        // Try to extract day name
        const dayMatch = lastAvailabilityMessage.body.match(/(?:on\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i);
        previousDate = dayMatch ? dayMatch[1] : undefined;
      }
    }

    // Check if this is a booking confirmation
    const confirmationPhrases = ['book', 'schedule', 'confirm', 'yes', 'yea', 'yeah', 'yup', 'sure'];
    const isConfirming = (
      // Has confirmation phrase
      confirmationPhrases.some(phrase => prompt.toLowerCase().includes(phrase)) ||
      // Or is asking to be booked "at that time"
      prompt.toLowerCase().includes('at that time')
    ) && lastAvailabilityMessage !== undefined;

    // Detect requested service
    const serviceMatch = prompt.toLowerCase().match(/(?:for|want|book)\s+(?:a\s+)?([a-z\s]+(?:wash|service|appointment))/);
    const requestedService = serviceMatch ? serviceMatch[1].trim() : undefined;

    console.log('Booking confirmation analysis:', {
      isConfirming,
      requestedService,
      previousTime,
      previousDate,
      lastAvailabilityMessage: lastAvailabilityMessage?.body
    });

    return {
      isConfirming,
      requestedService,
      previousTime,
      previousDate
    };
  }

  async generateResponse(prompt: string, context: MessageContext): Promise<AIResponse> {
    try {
      console.log('🤖 Generating AI response for prompt:', prompt);
      console.log('📝 Context:', JSON.stringify(context, null, 2));

      // Clean up message history - remove example responses and formatting
      const cleanHistory = context.messageHistory?.map(msg => ({
        ...msg,
        body: msg.body
          .replace(/Example Response:?\s*["']|["']\s*$|Type your response here:.*/i, '')
          .replace(/Response:[\s\S]*?Solution:/g, '')
          .replace(/\[.*?\]/g, '')
          .replace(/```.*```/g, '')
          .replace(/<[^>]+>/g, '')
          .trim()
      })).filter(msg => msg.body.length > 0) || [];

      const quickPrompt = `<system>You are a helpful business employee managing appointments and inquiries.

CONTEXT:
- You have access to tools to check availability and create bookings
- Business hours: ${context.businessHours}
- Company info: ${context.companyKnowledge?.about || ''}
- Services: ${JSON.stringify(context.companyKnowledge?.services || [])}
- Recent conversation:
${cleanHistory.slice(-5).map(m => `${m.direction === 'inbound' ? 'Client' : 'You'}: ${m.body}`).join('\n')}

Your goal is to:
1. For availability questions:
   - Use the checkAvailability tool with:
     companyId: "${context.companyId}"
     meetingTime: (the requested time in ISO format)
     duration: 60 (default)
   - Based on the result, tell the client if the slot is available

2. For booking requests:
   - First check availability
   - If available, use createMeeting tool with:
     companyId: "${context.companyId}"
     clientId: "${context.clientId}"
     meetingTypeId: (get from getMeetingTypes tool)
     meetingTime: (the requested time in ISO format)
     title: (based on service type)

3. Keep responses casual and under 160 characters

Current message: ${prompt}</system>`;

      // Call MCP tools directly based on the message
      if (prompt.toLowerCase().includes('opening') || prompt.toLowerCase().includes('available')) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(15, 0, 0, 0); // 3pm

        try {
          const result = await toolHandlers.checkAvailability({
            companyId: context.companyId,
            meetingTime: tomorrow.toISOString(),
            duration: 60
          }, {});

          const availability = JSON.parse(result.content[0].text);
          
          if (availability.available) {
            return {
              response: `Hey! Yeah, we've got that spot open ${availability.formattedDate} at ${availability.formattedTime}. What kind of service would you like?`,
              intent: 'scheduling',
              messageType: 'normal',
              newTone: 'casual'
            };
          } else {
            return {
              response: "Sorry, that time slot is already booked. Would you like to check another time?",
              intent: 'scheduling',
              messageType: 'normal',
              newTone: 'casual'
            };
          }
        } catch (error) {
          console.error('Error checking availability:', error);
          return {
            response: "Sorry, I'm having trouble checking our schedule. Could you try again in a moment?",
            intent: 'needs_human',
            messageType: 'error'
          };
        }
      }

      // For other messages, use the AI model
      const response = await fetch(
        "https://api-inference.huggingface.co/models/meta-llama/Meta-Llama-3-8B-Instruct",
        {
          headers: { 
            "Authorization": `Bearer ${this.huggingfaceApiKey}`,
            "Content-Type": "application/json"
          },
          method: "POST",
          body: JSON.stringify({
            inputs: `<s>[INST] ${quickPrompt} [/INST]`,
            parameters: {
              max_new_tokens: 100,
              temperature: 0.7,
              top_p: 0.9,
              top_k: 50,
              do_sample: true,
              repetition_penalty: 1.2,
              return_full_text: false,
              stop: ["</s>", "[/INST]", "[INST]", "<s>"]
            }
          })
        }
      );

      if (response.ok) {
        const result = await response.json();
        const aiResponse = result[0].generated_text
          .split('<assistant>').pop()
          ?.split('</assistant>')[0]
          ?.trim();

        if (aiResponse) {
          return {
            response: this.formatResponseForReadability(aiResponse),
            intent: 'scheduling',
            messageType: 'normal',
            newTone: 'casual'
          };
        }
      }

      return {
        response: "I'm having trouble understanding. Could you please try again?",
        intent: 'needs_human',
        messageType: 'error'
      };

    } catch (error) {
      console.error('❌ Error generating response:', error);
      return {
        response: "I'm having trouble right now. Could you please try again in a moment?",
        intent: 'needs_human',
        messageType: 'error'
      };
    }
  }

  private buildSystemPrompt(knowledge?: CompanyKnowledge): string {
    if (!knowledge) {
      return `You are a helpful human employee texter for a business.`;
    }

    return `
You are an AI assistant for ${knowledge.about || 'a business'}. 

Company Context:
${knowledge.about || 'No company information provided.'}

${knowledge.services?.length ? `Services Offered:
${knowledge.services.join('\n')}` : ''}

${knowledge.policies ? `Company Policies:
${knowledge.policies}` : ''}

${knowledge.faqs?.length ? `Frequently Asked Questions:
${knowledge.faqs.map(faq => `Q: ${faq.question}\nA: ${faq.answer}`).join('\n\n')}` : ''}

Instructions:
- Use the company knowledge to provide accurate responses
- Maintain a ${knowledge.tone || 'professional'} tone
- If user asks about something not in knowledge base, offer to connect them with a human agent
- For service inquiries, provide specific details from the company's service list
${knowledge.customInstructions || ''}
`;
  }

  async analyzeIntent(message: string, context: MessageContext) {
    try {
      const systemPrompt = this.buildSystemPrompt(context.companyKnowledge);
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY!,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `Analyze this message and determine if it needs human attention: ${message}` }
          ],
          model: 'claude-3-opus-20240229',
          max_tokens: 500,
          temperature: 0.3,
        })
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      const analysis = data.content[0].text;

      // Parse the analysis to determine intent and confidence
      const needsHuman = analysis.toLowerCase().includes('needs human') || 
                        analysis.toLowerCase().includes('human attention');

      return {
        intent: needsHuman ? 'needs_human' : 'can_handle',
        confidence: needsHuman ? 0.8 : 0.9,
        needsHuman,
        response: needsHuman ? undefined : analysis
      };
    } catch (error) {
      console.error('AI Analysis Error:', error);
      throw error;
    }
  }

  private async getCompanyContext(prompt: string, companyId: string): Promise<CompanyContext | null> {
    try {
      // Fetch company settings and AI knowledge
      const { data: companySettings, error: settingsError } = await supabase
        .from('company_settings')
        .select('*')
        .eq('company_id', companyId)
        .maybeSingle();

      if (settingsError) {
        console.error('Error fetching company settings:', settingsError);
        return null;
      }

      // Get the raw company data for business hours
      const { data: company } = await supabase
        .from('companies')
        .select('*')
        .eq('id', companyId)
        .single();

      // Fetch available services
      const { data: services } = await supabase
        .from('services')
        .select('*')
        .eq('company_id', companyId);

      // Fetch existing appointments/meetings
      const { data: meetings } = await supabase
        .from('meetings')
        .select('*')
        .eq('company_id', companyId)
        .gte('date', new Date().toISOString()); // Only future meetings

      // Format the data for AI consumption
      const context: CompanyContext = {
        companySettings: company || {},
        services: services?.map(s => ({
          name: String(s.name),
          description: String(s.description),
          duration: Number(s.duration),
          price: Number(s.price)
        })) || [],
        availability: {
          existingMeetings: meetings?.map(m => ({
            date: String(m.date),
            time: String(m.time),
            service: String(m.service),
            duration: Number(m.duration)
          })) || [],
          unavailableDates: [],
          businessHours: {}
        }
      };

      return context;
    } catch (error) {
      console.error('Error fetching company context:', error);
      return null;
    }
  }

  private isTooSimilar(newResponse: string, lastResponse: string): boolean {
    // Skip similarity check for scheduling responses
    if (newResponse.toLowerCase().includes('appointment') || 
        lastResponse.toLowerCase().includes('appointment') ||
        newResponse.toLowerCase().includes('book') ||
        lastResponse.toLowerCase().includes('book') ||
        newResponse.toLowerCase().includes('schedule') ||
        lastResponse.toLowerCase().includes('schedule')) {
      return false;
    }

    const similarity = this.calculateSimilarity(this.clean(newResponse), this.clean(lastResponse));
    return similarity > 0.6;
  }

  private calculateSimilarity(str1: string, str2: string): number {
    const words1 = new Set(str1.split(' '));
    const words2 = new Set(str2.split(' '));
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    return intersection.size / union.size;
  }

  private clean(text: string): string {
    return text
      .toLowerCase()
      .replace(/hey there|how about you|looking forward|wrapping up|just|here at|good|thanks|doing|working|chillin|nm|hbu|whats up|how's it going/g, '')
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .replace(/\d+/g, '')
      .trim();
  }

  async logInteraction(userId: string, prompt: string, response: string) {
    try {
      await fetch(`${this.supabaseUrl}/rest/v1/ai_interactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': this.supabaseKey,
          'Authorization': `Bearer ${this.supabaseKey}`,
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          user_id: userId,
          prompt,
          response,
          model: 'EleutherAI/gpt-neo-125m',
          created_at: new Date().toISOString()
        })
      });
    } catch (error) {
      console.error('Failed to log interaction:', error);
    }
  }

  private formatResponseForReadability(text: string): string {
    return text
      .replace(/<[^>]+>|```[\s\S]*?```/g, '')
      .replace(/Example Response:?\s*["']|["']\s*$|Type your response here:.*/i, '')
      .replace(/\s+/g, ' ')
      .replace(/([.!?])([A-Za-z])/g, '$1 $2')
      .replace(/,([A-Za-z])/g, ', $1')
      .trim();
  }
}