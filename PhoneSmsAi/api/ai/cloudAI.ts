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
  company_id: string;
  is_default: boolean;
  requires_approval: boolean;
  created_at: string;
  updated_at: string;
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

      // Clean up message history with a simpler approach
      const cleanHistory = (context.messageHistory || [])
        .filter(msg => msg && typeof msg.body === 'string' && msg.body.trim().length > 0)
        .map(msg => ({
          direction: msg.direction,
          body: msg.body.replace(/<[^>]+>|```[\s\S]*?```/g, '').trim()
        }))
        .slice(-5);
        
      console.log('Clean history:', JSON.stringify(cleanHistory));

      // Get company data
      const { data: company, error: companyError } = await supabase
        .from('companies')
        .select('*')
        .eq('id', context.companyId)
        .single();
      
      if (companyError) {
        console.error('Error fetching company data:', companyError);
      }
      
      console.log('Company data:', JSON.stringify(company || {}));

      // Get available meeting types for context
      let meetingTypes = [];
      try {
        if (toolHandlers && typeof toolHandlers === 'object' && 'getMeetingTypes' in toolHandlers) {
          const getMeetingTypesHandler = (toolHandlers as any).getMeetingTypes;
          if (typeof getMeetingTypesHandler === 'function') {
            const typesResult = await getMeetingTypesHandler({ companyId: context.companyId }, {});
            meetingTypes = typesResult?.content?.[0]?.text ? JSON.parse(typesResult.content[0].text) : [];
            console.log('Meeting types loaded:', meetingTypes.length);
          }
        }
      } catch (mtError) {
        console.error('Error fetching meeting types:', mtError);
      }

      const quickPrompt = `You are a helpful business employee managing appointments and inquiries.

IMPORTANT: You MUST respond with ONLY a single JSON object. No other text or explanations.
Your response will be parsed as JSON, so it must be valid JSON format.

Current Date/Time Context:
${JSON.stringify({
  currentDate: new Date().toISOString(),
  dayOfWeek: new Date().toLocaleString('en-US', { weekday: 'long' }),
  tomorrowDate: new Date(new Date().setDate(new Date().getDate() + 1)).toISOString(),
  companyLocation: {
    city: company?.city,
    country: company?.country
  }
}, null, 2)}

Company Context:
${JSON.stringify({
  name: company?.name,
  businessHours: JSON.parse(company?.business_hours || '{}'),
  city: company?.city,
  country: company?.country,
  about: company?.knowledge?.about,
  tone: 'casual'
}, null, 2)}

Meeting Types:
${JSON.stringify(meetingTypes || [], null, 2)}

CONTEXT:
- You have access to tools to check availability and create bookings
- Business hours: ${JSON.stringify(JSON.parse(company?.business_hours || '{}'))}
- Company info: ${company?.knowledge?.about || ''}
- Services: ${JSON.stringify(company?.knowledge?.services || [])}
- Recent conversation:
${cleanHistory.map(m => `${m.direction === 'inbound' ? 'Client' : 'You'}: ${m.body}`).join('\n')}

Conversation Analysis:
- If client mentioned a time (like "4pm tomorrow"), they want to book at that time
- If client mentioned a service after you asked what service they prefer, you should book that service
- If the last message was asking about service preferences and client responded with a service type, complete the booking

Your goal is to:
1. For availability questions:
   - Use the checkAvailability tool with:
     companyId: "${context.companyId}"
     meetingTime: (the requested time in ISO format and timzone in city ${company?.city}) and country (${company?.country})
     duration: 60 (default)
   - Based on the result, tell the client if the slot is available

2. For booking requests:
   - First check availability (if not already checked)
   - Once client has specified service type, use createMeeting tool with:
     companyId: "${context.companyId}"
     clientId: "${context.clientId}"
     meetingTypeId: (choose based on service mentioned)
     meetingTime: (the requested time in ISO format and timzone in city ${company?.city}) and country (${company?.country})
     title: (based on service type, like "Car wash" or "Cleaning")
     duration: 60 (default)

3. Keep responses casual and under 160 characters

Current Message: ${prompt}

Available tools:

1. checkAvailability - Check if a time slot is available
Parameters:
- companyId (string, required)
- meetingTime (ISO date string and timzone in city ${company?.city}) and country (${company?.country}, required)
- duration (number in minutes, optional)

2. createMeeting - Book a new appointment
Parameters:
- companyId (string, required)
- clientId (string, required)
- meetingTypeId (string, required)
- meetingTime (ISO date string and timzone in city ${company?.city}) and country (${company?.country}, required)
- title (string, required)
- duration (number in minutes, optional)
- isVirtual (boolean, optional)
- notes (string, optional)

3. getMeetingTypes - Get available service types
Parameters:
- companyId (string, required)

Response Format Options (choose ONE):

For checking availability:
{
  "tool": "checkAvailability",
  "parameters": {
    "companyId": "${context.companyId}",
    "meetingTime": "ISO date string for requested time (find the timzone using city ${company?.city}) and country (${company?.country})",
    "duration": number
  },
  "userMessage": "your casual response here"
}

For booking an appointment:
{
  "tool": "createMeeting",
  "parameters": {
    "companyId": "${context.companyId}",
    "clientId": "${context.clientId}",
    "meetingTypeId": "meeting type id from the meetingTypes list",
    "meetingTime": "ISO date string for requested time (convert to UTC)",
    "title": "title based on service type like 'Car wash' or 'Cleaning'",
    "duration": 60
  },
  "userMessage": "your response here using a casual tone"
}

For a simple text response:
{
  "message": "your response here"
}

For when you need human help:
{
  "needsHuman": true,
  "message": "reason for needing human help"
}

Requirements:
- Response MUST be a single, valid JSON object
- No text before or after the JSON
- No code blocks, quotes or other formatting
- Messages must be under 160 characters
- Use a casual, friendly tone
- All dates must be in ISO format in UTC
- All durations must be numbers in minutes
- When checking availability for "tomorrow", use ${new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().split('T')[0]} as the date
- Use client's timezone based on their city (${company?.city}) and country (${company?.country}) for all date/time handling
- If the last message was about service type, book that service using the previously discussed time
- Find the right meetingTypeId from the meetingTypes array based on service name similarity`;

      console.log('Sending prompt to AI...');

      try {
        // Add timeout to fetch request using AbortController
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
        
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
                max_new_tokens: 500,
                temperature: 0.5,
                top_p: 0.95,
                top_k: 50,
                do_sample: true,
                repetition_penalty: 1.2,
                return_full_text: false
              }
            }),
            signal: controller.signal
          }
        );
        
        clearTimeout(timeoutId);

        console.log('API response status:', response.status);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error('API error response:', errorText);
          throw new Error(`API returned ${response.status}: ${errorText}`);
        }

        const result = await response.json();
        console.log('Raw AI response:', JSON.stringify(result));
        
        let aiResponse = result[0]?.generated_text?.trim() || "";
        console.log('Raw AI response:', aiResponse);

        // Clean up the response to extract just the JSON
        aiResponse = aiResponse
          .replace(/```json\s*|\s*```/g, '') // Remove code blocks
          .replace(/^[^{]*({[\s\S]*})[^}]*$/, '$1') // Extract just the JSON object
          .trim();

        // Add more rigorous JSON extraction - find all JSON objects and use the most complete one
        const jsonMatches = aiResponse.match(/\{(?:[^{}]|(?:\{[^{}]*\}))*\}/g) || [];
        console.log('Found JSON matches:', jsonMatches.length);

        if (jsonMatches.length > 0) {
          // Filter out empty objects
          const nonEmptyMatches = jsonMatches.filter((match: string) => match !== '{}' && match.length > 10);
          
          if (nonEmptyMatches.length > 0) {
            // Find the JSON with tool and parameters if available
            const toolMatch = nonEmptyMatches.find((match: string) => 
              match.includes('"tool"') && 
              (match.includes('"checkAvailability"') || match.includes('"createMeeting"'))
            );
            
            // Use the tool match if found, otherwise the first non-empty match
            aiResponse = toolMatch || nonEmptyMatches[0];
            console.log('Selected best JSON object from response');
          } else {
            // Use the first match if no non-empty matches
            aiResponse = jsonMatches[0];
          }
        } else if (!aiResponse.startsWith('{')) {
          console.error('Response does not contain valid JSON');
          throw new Error('Invalid JSON response format');
        }

        console.log('Cleaned AI response:', aiResponse);

        try {
          // Ensure we have complete JSON before parsing
          let balancedJSON = aiResponse;
          // Count open and close braces to ensure the JSON is balanced
          const openBraces = (balancedJSON.match(/\{/g) || []).length;
          const closeBraces = (balancedJSON.match(/\}/g) || []).length;
          
          if (openBraces > closeBraces) {
            // Add missing closing braces
            for (let i = 0; i < (openBraces - closeBraces); i++) {
              balancedJSON += '}';
            }
            console.log('Fixed unbalanced JSON by adding closing braces');
          }
          
          if (balancedJSON.trim() === '' || !balancedJSON.includes('{')) {
            // If no valid JSON, treat as a regular text response
            console.log('No valid JSON found, treating response as text');
            return {
              response: aiResponse,
              intent: 'auto',
              messageType: 'normal',
              newTone: 'casual'
            };
          }
          
          const parsedResponse = JSON.parse(balancedJSON) as ParsedAIResponse;
          console.log('Parsed AI response:', parsedResponse);

          // Validate the response format
          if (!parsedResponse || typeof parsedResponse !== 'object') {
            throw new Error('Invalid response format');
          }

          // Validate tool parameters if present
          if (parsedResponse.tool && parsedResponse.parameters) {
            // Ensure required parameters are present and properly typed
            if (parsedResponse.tool === 'checkAvailability') {
              const params = parsedResponse.parameters as CheckAvailabilityParams;
              if (!params.companyId || !params.meetingTime) {
                throw new Error('Missing required parameters for checkAvailability');
              }
              // Ensure duration is a number
              if (params.duration) {
                params.duration = Number(params.duration);
                if (isNaN(params.duration)) {
                  throw new Error('Duration must be a number');
                }
              }
            } else if (parsedResponse.tool === 'createMeeting') {
              const params = parsedResponse.parameters as CreateMeetingParams;
              const required: Array<keyof CreateMeetingParams> = ['companyId', 'clientId', 'meetingTypeId', 'meetingTime', 'title'];
              if (!required.every(param => param in params)) {
                throw new Error('Missing required parameters for createMeeting');
              }
              // Ensure duration is a number if present
              if (params.duration) {
                params.duration = Number(params.duration);
                if (isNaN(params.duration)) {
                  throw new Error('Duration must be a number');
                }
              }
            }
          }

          // Handle the response based on its type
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
              console.log(`Executing tool: ${parsedResponse.tool}`, parsedResponse.parameters);
              const toolResult = await handler(parsedResponse.parameters, {});
              console.log('Tool result:', JSON.stringify(toolResult));
              
              // Use the userMessage if provided, otherwise return a generic response
              if (parsedResponse.userMessage && parsedResponse.userMessage.trim().length > 0) {
                return {
                  response: parsedResponse.userMessage,
                  intent: 'scheduling',
                  messageType: 'normal',
                  newTone: 'casual'
                };
              }
              
              // For backward compatibility, still provide the follow-up as an option
              // but only if no userMessage was provided
              const followUpPrompt = `Previous message: ${prompt}

Tool ${parsedResponse.tool} returned:
${JSON.stringify(toolResult, null, 2)}

Generate a natural, casual response under 160 characters.
ONLY respond with a JSON object: { "message": "your response here" }`;

              console.log('Sending follow-up prompt to AI...');
              
              // Add timeout to follow-up request
              const followUpController = new AbortController();
              const followUpTimeoutId = setTimeout(() => followUpController.abort(), 10000);
              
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
                      max_new_tokens: 300,
                      temperature: 0.5,
                      top_p: 0.95,
                      top_k: 50,
                      do_sample: true,
                      repetition_penalty: 1.2,
                      return_full_text: false
                    }
                  }),
                  signal: followUpController.signal
                }
              );
              
              clearTimeout(followUpTimeoutId);

              if (followUpResponse.ok) {
                const followUpResult = await followUpResponse.json();
                let followUpText = followUpResult[0]?.generated_text?.trim() || "";
                
                // Clean up follow-up response
                followUpText = followUpText
                  .replace(/```json\s*|\s*```/g, '')
                  .replace(/^[^{]*({[\s\S]*})[^}]*$/, '$1')
                  .trim();
                
                // Extract JSON with regex
                const followUpJsonMatch = followUpText.match(/\{(?:[^{}]|(?:\{[^{}]*\}))*\}/g);
                if (followUpJsonMatch) {
                  followUpText = followUpJsonMatch[0];
                } else if (!followUpText.startsWith('{')) {
                  throw new Error('Invalid follow-up response format');
                }
                
                // Balance JSON
                let balancedFollowUpJSON = followUpText;
                const followUpOpenBraces = (balancedFollowUpJSON.match(/\{/g) || []).length;
                const followUpCloseBraces = (balancedFollowUpJSON.match(/\}/g) || []).length;
                
                if (followUpOpenBraces > followUpCloseBraces) {
                  // Add missing closing braces
                  for (let i = 0; i < (followUpOpenBraces - followUpCloseBraces); i++) {
                    balancedFollowUpJSON += '}';
                  }
                }

                try {
                  const followUpParsed = JSON.parse(balancedFollowUpJSON);
                  if (followUpParsed.message && followUpParsed.message.trim().length > 0) {
                    return {
                      response: followUpParsed.message,
                      intent: 'scheduling',
                      messageType: 'normal',
                      newTone: 'casual'
                    };
                  }
                } catch (followUpError) {
                  console.error('Error parsing follow-up JSON:', followUpError);
                  throw followUpError;
                }
              }
            }
          }

          if (parsedResponse.message && parsedResponse.message.trim().length > 0) {
            return {
              response: parsedResponse.message,
              intent: 'scheduling',
              messageType: 'normal',
              newTone: 'casual'
            };
          }
          
          throw new Error('No valid response generated');
        } catch (parseError) {
          console.error('Error parsing or validating JSON:', parseError);
          throw parseError;
        }
      } catch (error: any) {
        // Handle timeout and other errors
        if (error.name === 'AbortError') {
          console.error('API request timed out');
          throw new Error('API request timed out after 10 seconds');
        }
        console.error('Error generating response:', error);
        throw error;
      }
    } catch (error) {
      console.error('Error generating response:', error);
      throw error;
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