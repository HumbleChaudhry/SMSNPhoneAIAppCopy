import { CompanyKnowledge } from '../src/types';
import { MessageContext } from '../../src/services/ai/messageTypes';
import { supabase } from '../../lib/supabase-api';
import twilio from 'twilio';
import mcpServer, { toolHandlers } from '../mcp/server';
import { z } from 'zod';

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

interface CheckAvailabilityParams {
  companyId: string;
  meetingTime: string;
  duration?: number;
}

interface CreateMeetingParams {
  companyId: string;
  clientId: string;
  meetingTypeId: string;
  meetingTime: string;
  title: string;
  duration?: number;
  isVirtual?: boolean;
  notes?: string;
}

type ToolParameters = {
  checkAvailability: CheckAvailabilityParams;
  createMeeting: CreateMeetingParams;
};

interface ParsedAIResponse {
  tool?: keyof typeof toolHandlers;
  parameters?: any;
  userMessage?: string;
  message?: string;
  needsHuman?: boolean;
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

      // Clean up message history
      const cleanHistory = context.messageHistory?.map(msg => ({
        ...msg,
        body: msg.body.replace(/<[^>]+>|```[\s\S]*?```/g, '').trim()
      })).filter(msg => msg.body.length > 0) || [];

      // Get company data
      const { data: company } = await supabase
        .from('companies')
        .select('*')
        .eq('id', context.companyId)
        .single();

      const quickPrompt = `You are a helpful business employee managing appointments and inquiries.

Company Information:
${JSON.stringify(company, null, 2)}

Recent conversation:
${cleanHistory.slice(-5).map(m => `${m.direction === 'inbound' ? 'Client' : 'You'}: ${m.body}`).join('\n')}

Current message: ${prompt}

You have access to these tools:

1. checkAvailability - Check if a time slot is available
Parameters:
- companyId (string, required)
- meetingTime (ISO date string, required)
- duration (number in minutes, optional)

2. createMeeting - Book a new appointment
Parameters:
- companyId (string, required)
- clientId (string, required)
- meetingTypeId (string, required)
- meetingTime (ISO date string, required)
- title (string, required)
- duration (number in minutes, optional)
- isVirtual (boolean, optional)
- notes (string, optional)

3. getMeetingTypes - Get available service types
Parameters:
- companyId (string, required)

ONLY respond with a valid JSON object in one of these formats:

For checking availability:
{
  "tool": "checkAvailability",
  "parameters": {
    "companyId": "${context.companyId}",
    "meetingTime": "ISO date string based on company timezone",
    "duration": "duration in minutes"
  },
  "userMessage": ""
}

For booking:
{
  "tool": "createMeeting",
  "parameters": {
    "companyId": "${context.companyId}",
    "clientId": "${context.clientId}",
    "meetingTypeId": "from getMeetingTypes result",
    "meetingTime": "ISO date string based on company timezone",
    "title": "service name",
    "duration": "duration in minutes"
  },
  "userMessage": ""
}

For regular responses:
{
  "message": ""
}

For when you need human help:
{
  "needsHuman": true,
  "message": ""
}

Rules:
1. Response MUST be valid JSON
2. Keep messages under 160 characters
3. Use casual, friendly tone
4. Do not include any text before or after the JSON
5. If you're unsure how to respond or need human help, use the needsHuman format
6. Let the AI generate ALL messages - do not provide example messages
7. Use company timezone from company data for all date/time handling`;

      const response = await fetch(
        "https://api-inference.huggingface.co/models/meta-llama/Meta-Llama-3-8B-Instruct",
        {
          headers: { 
            "Authorization": `Bearer ${this.huggingfaceApiKey}`,
            "Content-Type": "application/json"
          },
          method: "POST",
          body: JSON.stringify({
            inputs: quickPrompt,
            parameters: {
              max_new_tokens: 200,
              temperature: 0.7,
              top_p: 0.9,
              top_k: 50,
              do_sample: true,
              repetition_penalty: 1.2,
              return_full_text: false
            }
          })
        }
      );

      if (response.ok) {
        const result = await response.json();
        let aiResponse = result[0].generated_text.trim();

        // Try to extract JSON from the response
        const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          return {
            response: "",
            intent: 'needs_human',
            messageType: 'normal',
            newTone: 'casual'
          };
        }

        try {
          const parsedResponse = JSON.parse(jsonMatch[0]) as ParsedAIResponse;

          if (parsedResponse.needsHuman) {
            return {
              response: parsedResponse.message || "",
              intent: 'needs_human',
              messageType: 'normal',
              newTone: 'casual'
            };
          }

          if (parsedResponse.tool && parsedResponse.parameters) {
            const handler = toolHandlers[parsedResponse.tool];
            if (handler) {
              const toolResult = await handler(parsedResponse.parameters, {});
              console.log('Tool result:', toolResult);
              
              // Send tool result back to AI for natural response generation
              const followUpPrompt = `Previous message: ${prompt}

Tool ${parsedResponse.tool} returned:
${JSON.stringify(toolResult, null, 2)}

Generate a natural, casual response under 160 characters based on this result.
ONLY respond with a JSON object: { "message": "your response here" }`;

              const followUpResponse = await fetch(
                "https://api-inference.huggingface.co/models/meta-llama/Meta-Llama-3-8B-Instruct",
                {
                  headers: { 
                    "Authorization": `Bearer ${this.huggingfaceApiKey}`,
                    "Content-Type": "application/json"
                  },
                  method: "POST",
                  body: JSON.stringify({
                    inputs: followUpPrompt,
                    parameters: {
                      max_new_tokens: 200,
                      temperature: 0.7,
                      top_p: 0.9,
                      top_k: 50,
                      do_sample: true,
                      repetition_penalty: 1.2,
                      return_full_text: false
                    }
                  })
                }
              );

              if (followUpResponse.ok) {
                const followUpResult = await followUpResponse.json();
                const followUpJson = followUpResult[0].generated_text.match(/\{[\s\S]*\}/)?.[0];
                if (followUpJson) {
                  const followUpParsed = JSON.parse(followUpJson);
                  return {
                    response: followUpParsed.message || "",
                    intent: 'scheduling',
                    messageType: 'normal',
                    newTone: 'casual'
                  };
                }
              }
            }
          }

          return {
            response: parsedResponse.message || "",
            intent: 'scheduling',
            messageType: 'normal',
            newTone: 'casual'
          };
        } catch (parseError) {
          console.error('Error parsing JSON:', parseError, 'Raw response:', aiResponse);
          return {
            response: "",
            intent: 'needs_human',
            messageType: 'normal',
            newTone: 'casual'
          };
        }
      }

      return {
        response: "",
        intent: 'needs_human',
        messageType: 'normal',
        newTone: 'casual'
      };

    } catch (error) {
      console.error('❌ Error generating response:', error);
      return {
        response: "",
        intent: 'needs_human',
        messageType: 'normal',
        newTone: 'casual'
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