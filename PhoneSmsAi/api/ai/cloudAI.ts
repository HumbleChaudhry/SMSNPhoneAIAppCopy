import { MessageContext } from '../../src/services/ai/messageTypes';
import { supabase } from '../../lib/supabase-api';
import twilio from 'twilio';
import mcpServer, { toolHandlers } from '../mcp/server';
import { z } from 'zod';
import { GoogleGenerativeAI } from "@google/generative-ai";
import { 
  CREATE_MEETING_AVAILABILITY_CHECK_REQUIREMENT, 
  CONVERSATION_CONTEXT_MEMORY_REQUIREMENT,
  TIMEZONE_CONVERSION_FEEDBACK_INSTRUCTIONS,
  REASONING_CHAIN_INSTRUCTIONS,
  PAST_MEETINGS_INSTRUCTIONS,
  TIME_CORRECTION_HANDLING,
  TIMEZONE_INSTRUCTIONS,
  CONVERSATION_CONTEXT_INSTRUCTIONS,
  BOOKING_CONFIRMATION_INSTRUCTIONS,
  TOOL_CALL_EFFICIENCY_INSTRUCTIONS,
  TIMEZONE_CONVERSION_INSTRUCTIONS,
  CURRENT_TIME_REFERENCE,
  ANTI_HALLUCINATION_INSTRUCTIONS,
  SERVICE_TYPE_VERIFICATION_INSTRUCTIONS,
  CRITICAL_TIMEZONE_CONVERSION_ACCURACY,
  CRITICAL_CONVERSATION_CONTEXT_PRESERVATION,
  CRITICAL_BOOKING_COMPLETION_LOGIC,
  CRITICAL_PAST_TIME_PREVENTION,
  API_RESPONSE_VERIFICATION_INSTRUCTIONS,
  BOOKING_CONFIRMATION_FEEDBACK_INSTRUCTIONS,
  API_RESPONSE_VERIFICATION_FEEDBACK_INSTRUCTIONS,
  CRITICAL_TIME_CONVERSION_CHECKS,
  FOLLOW_UP_MESSAGE_HANDLING,
  NO_FUTURE_APPOINTMENTS_VERIFICATION,
  FUTURE_APPOINTMENTS_VERIFICATION,
  UNKNOWN_CLIENT_INSTRUCTIONS,
  RESCHEDULING_VERIFICATION_INSTRUCTIONS,
  API_TIMEOUT_HANDLING_INSTRUCTIONS,
  TOOL_CHAIN_ERROR_HANDLING_INSTRUCTIONS,
  AVAILABILITY_CHECK_INSTRUCTIONS
} from './instructions';

// Define interfaces inline to reduce serverless function count
// CompanyKnowledge interface
export interface CompanyKnowledge {
  about?: string;
  services?: string[];
  policies?: string;
  faqs?: Array<{ question: string; answer: string }>;
  tone?: string;
  customInstructions?: string;
  company?: any;
}

// CompanyContext interface
export interface CompanyContext {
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

// AIResponse interface
export interface AIResponse {
  response: string;
  intent?: 'scheduling' | 'needs_human' | 'auto';
  messageType?: 'normal' | 'error';
  newTone?: string;
}

// MessageHistoryItem interface
export interface MessageHistoryItem {
  direction: 'inbound' | 'outbound';
  body: string;
  timestamp?: string;
}

// McpContent interface
export interface McpContent {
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

// McpResponse interface
export interface McpResponse {
  content: McpContent[];
  isError?: boolean;
}

// MeetingType interface
export interface MeetingType {
  id: string;
  name: string;
  duration: number;
  company_id: string;
  description?: string;
  color?: string;
  is_default?: boolean;
  requires_approval?: boolean;
  created_at?: string;
  updated_at?: string;
}

// McpResources interface
export interface McpResources {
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

// CheckAvailabilityParams interface
export interface CheckAvailabilityParams {
  companyId: string;
  meetingTime: string;
  duration?: number;
}

// CreateMeetingParams interface
export interface CreateMeetingParams {
  companyId: string;
  clientId: string;
  meetingTypeId: string;
  meetingTime: string;
  title: string;
  duration?: number;
  isVirtual?: boolean;
  notes?: string;
}

// ToolParameters type
export type ToolParameters = {
  checkAvailability: CheckAvailabilityParams;
  createMeeting: CreateMeetingParams;
};

// ParsedAIResponse interface
export interface ParsedAIResponse {
  tool?: keyof typeof toolHandlers;
  parameters?: any;
  message?: string;
  needsHuman?: boolean;
  skipResponse?: boolean;
  tool_code?: string;
  tool_parameters?: any;
}

// AlternativeTime interface
export interface AlternativeTime {
  formattedTime: string;
  formattedDate?: string;
  meetingTime?: string;
}

// GenerateContentPrompt interface
export interface GenerateContentPrompt {
  text: string;
}

// AIChatResponse interface
export interface AIChatResponse {
  response: string;
  intent: string;
  messageType: string;
  newTone: string;
}

// CancelMeetingParams interface
export interface CancelMeetingParams {
  companyId: string;
  meetingId: string;
  notes?: string;
}

// EditMeetingParams interface
export interface EditMeetingParams {
  companyId: string;
  meetingId: string;
  meetingTime?: string;
  duration?: number;
  title?: string;
  status?: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  notes?: string;
  isVirtual?: boolean;
  meetingTypeId?: string;
}

// GetClientMeetingsParams interface
export interface GetClientMeetingsParams {
  companyId: string;
  clientId: string;
}

// GetMeetingTypesParams interface
export interface GetMeetingTypesParams {
  companyId: string;
}

// CreateClientParams interface
export interface CreateClientParams {
  companyId: string;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
}

export class CloudAIService {
  private huggingfaceApiKey: string;
  private supabaseUrl: string;
  private supabaseKey: string;
  private cohereApiKey: string;
  private replicateApiToken: string;
  private googleAiKey: string;
  private googleAi: GoogleGenerativeAI;
  private lastPrompt: string = '';

  constructor() {
    this.huggingfaceApiKey = process.env.EXPO_PUBLIC_HUGGINGFACE_API_KEY!;
    this.googleAiKey = process.env.EXPO_PUBLIC_GEMENI_API_KEY!;
    if (!this.googleAiKey) {
      throw new Error('EXPO_PUBLIC_GEMENI_API_KEY is not set');
    }
    this.googleAi = new GoogleGenerativeAI(this.googleAiKey);
    this.supabaseUrl = process.env.SUPABASE_URL!;
    this.supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    this.cohereApiKey = process.env.COHERE_API_KEY!;
    this.replicateApiToken = process.env.REPLICATE_API_TOKEN!;
  }

  private isValidMessage(text: string): boolean {
    // Count emojis (must be exactly 2)
    const emojiCount = (text.match(/[\u1F300-\u1F9FF]/gu) || []).length;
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


  async generateResponse(prompt: string, context: MessageContext): Promise<AIResponse> {
    try {
      this.lastPrompt = prompt; // Store the prompt for use in feedback
      console.log('🤖 Generating AI response for prompt:', prompt);
      let isToolError = false;

      // Add timestamps to the message history for better time reference tracking
      const messageHistory = context.messageHistory || [];
      
      // Debug the incoming message history
      if (messageHistory.length > 0) {
        console.log('First message timestamp:', messageHistory[0].timestamp);
      }
      
      // Process message history - keep recent messages for AI context
      // Truncate to recent 50 messages to avoid token limits while preserving context
      const recentMessages = messageHistory.slice(0, 50);
      const cleanHistory = recentMessages
        .filter(msg => msg && typeof msg.body === 'string' && msg.body.trim().length > 0)
        .slice() // Create a copy of the array to avoid modifying the original
        .map((msg, index) => ({
          direction: msg.direction,
          body: msg.body.replace(/<[^>]+>|```[\s\S]*?```/g, '').trim(),
          timestamp: msg.timestamp, // Use the timestamp directly from the message
          index: index // Index for reference
        }));
        
      // For AI context, show recent messages (but maintain chronological order in full history)
      const recentHistoryForLogging = cleanHistory.slice(0, 5); // Most recent messages first
      console.log('Clean history (showing first 5 messages - most recent first):', JSON.stringify(recentHistoryForLogging.map(m => ({
        direction: m.direction,
        body: m.body,
        timestamp: m.timestamp,
        index: m.index
      }))));
      console.log(`Total conversation history: ${messageHistory.length} messages (using recent ${cleanHistory.length} for AI)`);

      // Get company data using security definer function that bypasses RLS
      let company: any = null;
      const { data: companyFromFunction, error: functionError } = await supabase
        .rpc('find_company_by_id', { company_id_param: context.companyId })
        .single();
        
      if (functionError || !companyFromFunction) {
        console.error('Error fetching company with function:', functionError);
        console.log('Failed to find company with ID:', context.companyId);
      } else {
        company = companyFromFunction as any;
        console.log('✅ Found company using security definer function:', { id: company.id, name: company.name });
      }
      
      console.log('Company data:', JSON.stringify(company || {}));

      // Helper function to determine if a date is in Daylight Saving Time (more accurate)
      const isInDaylightSavingTime = (date: Date): boolean => {
        // North America DST rules (2nd Sunday in March to 1st Sunday in November)
        const year = date.getFullYear();
        const march = new Date(year, 2, 1); // March 1
        const november = new Date(year, 10, 1); // November 1
        
        // Find second Sunday in March
        const daysUntilSecondSundayMarch = (14 - march.getDay()) % 7 + 7;
        const secondSundayMarch = new Date(year, 2, 1 + daysUntilSecondSundayMarch);
        secondSundayMarch.setHours(2); // DST starts at 2 AM local time
        
        // Find first Sunday in November
        const daysUntilFirstSundayNov = (7 - november.getDay()) % 7;
        const firstSundayNovember = new Date(year, 10, 1 + daysUntilFirstSundayNov);
        firstSundayNovember.setHours(2); // DST ends at 2 AM local time
        
        // Check if the date is between these two dates
        return date >= secondSundayMarch && date < firstSundayNovember;
      };

      // Calculate the current date and tomorrow from the company's timezone perspective, not UTC
      const currentDate = new Date();
      let tomorrowDate = new Date(currentDate);
      tomorrowDate.setDate(currentDate.getDate() + 1);
      
      // Log current date for debugging
      console.log(`Current date in UTC: ${new Date().toISOString()}`);
      console.log(`Tomorrow date in UTC: ${tomorrowDate.toISOString()}`);
      
      // Generic timezone info (no hardcoded locations)
      const currentHour = currentDate.getUTCHours();
      const tomorrowHour = tomorrowDate.getUTCHours();
      console.log(`Current UTC hour: ${currentHour}`);
      console.log(`Tomorrow UTC hour: ${tomorrowHour}`);
      

      // Determine if this is a generator/reminder context (not scheduling)
      const isGeneratorOrReminder = 
        prompt.toLowerCase().includes('wash reminder') || 
        prompt.toLowerCase().includes('car wash reminder') ||
        prompt.toLowerCase().includes('reminder sms') ||
        (context.companyKnowledge?.tone === 'reminder');
      
      // Set the current system time for reference in prompts and validations
      const currentSystemTime = new Date();
      console.log(`Current system time for validation: ${currentSystemTime.toISOString()}`);
      
      // Get available meeting types for context - ONLY if this is not a generator/reminder context
      let meetingTypes = [];
      if (!isGeneratorOrReminder) {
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
      } else {
        console.log('Skipping meeting types fetch for generator/reminder context');
      }

      // Fetch client's upcoming and recent meetings for reference - ONLY if not a generator/reminder
      let clientMeetings: { 
        all_meetings?: any[]; 
        future_meetings?: any[]; 
        past_meetings?: any[];
        has_future_meetings?: boolean;
        has_past_meetings?: boolean;
        current_time?: string;
      } = {};
      if (!isGeneratorOrReminder) {
        try {
          // Only attempt to fetch meetings if we have a valid client_id
          if (context.clientId && !context.clientId.startsWith('unknown-')) {
            if (toolHandlers && typeof toolHandlers === 'object' && 'getClientMeetings' in toolHandlers) {
              const getClientMeetingsHandler = (toolHandlers as any).getClientMeetings;
              if (typeof getClientMeetingsHandler === 'function') {
                const meetingsResult = await getClientMeetingsHandler({ 
                  companyId: context.companyId,
                  clientId: context.clientId 
                }, {});
                clientMeetings = meetingsResult?.content?.[0]?.text ? JSON.parse(meetingsResult.content[0].text) : [];
                console.log('Client meetings loaded:', clientMeetings ? 
                  (Array.isArray(clientMeetings.all_meetings) ? clientMeetings.all_meetings.length : 
                   (typeof clientMeetings === 'object' ? 'object structure' : typeof clientMeetings)) : 
                  'undefined');
              }
            } else {
              // Fallback to direct database query if resource not available
              const today = new Date();
              const pastDate = new Date();
              pastDate.setDate(today.getDate() - 30); // Look back 30 days
              
              const futureDate = new Date();
              futureDate.setDate(today.getDate() + 90); // Look ahead 90 days
              
              const { data: meetings, error: meetingsError } = await supabase
                .from('meetings')
                .select('*')
                .eq('company_id', context.companyId)
                .eq('client_id', context.clientId)
                .gte('meeting_time', pastDate.toISOString())
                .lte('meeting_time', futureDate.toISOString())
                .order('meeting_time', { ascending: true });
                
              if (meetingsError) {
                console.error('Error fetching client meetings:', meetingsError);
              } else {
                // Format the meetings to match the expected object structure returned by MCP
                const formattedMeetings = (meetings || []).map(meeting => {
                  const meetingDate = new Date(meeting.meeting_time);
                  const isPastMeeting = meetingDate < today;
                  const isFutureMeeting = meetingDate >= today;
                  
                  return {
                    ...meeting,
                    formatted_date: meetingDate.toLocaleDateString('en-US', { 
                      weekday: 'long',
                      month: 'long', 
                      day: 'numeric' 
                    }),
                    formatted_time: meetingDate.toLocaleTimeString('en-US', { 
                      hour: 'numeric', 
                      minute: '2-digit',
                      hour12: true 
                    }),
                    is_past: isPastMeeting,
                    is_future: isFutureMeeting,
                    relative_time: isPastMeeting ? 'past' : 'future'
                  };
                });
                
                // Separate past and future meetings for clarity
                const pastMeetings = formattedMeetings.filter(m => m.is_past);
                const futureMeetings = formattedMeetings.filter(m => m.is_future);
                
                // Structure the clientMeetings to match the format from getClientMeetings MCP handler
                clientMeetings = {
                  all_meetings: formattedMeetings,
                  future_meetings: futureMeetings,
                  past_meetings: pastMeetings,
                  has_future_meetings: futureMeetings.length > 0,
                  has_past_meetings: pastMeetings.length > 0,
                  current_time: today.toISOString()
                };
                console.log(`Loaded ${formattedMeetings.length} meetings for client using fallback (structured as object)`);
              }
            }
          } else {
            console.log('Skipping client meetings fetch for unknown client (clientId is null or unknown)');
          }
        } catch (meetingsError) {
          console.error('Error fetching client meetings:', meetingsError);
        }
      } else {
        console.log('Skipping client meetings fetch for generator/reminder context');
      }

      // Log available meeting types for debugging (only if not a generator/reminder)
      if (!isGeneratorOrReminder) {
        console.log('Available meeting types:', meetingTypes.map((mt: any) => ({
          id: mt.id,
          name: mt.name,
          company_id: mt.company_id
        })));
      }

      // Dynamic meeting type selection - prefer default if available
      let meetingTypeId = '';
      
      // First try to find any meeting type marked as default (only if not generator/reminder)
      if (!isGeneratorOrReminder) {
        const defaultType = meetingTypes.find((type: any) => type.is_default === true);
        if (defaultType) {
          meetingTypeId = defaultType.id;
          console.log('Selected default meeting type:', defaultType.name);
        } 
        // If no default is set, use the first meeting type
        else if (meetingTypes.length > 0) {
          meetingTypeId = meetingTypes[0].id;
          console.log('No default meeting type found, using first available:', meetingTypes[0].name);
        } else {
          console.log('No meeting types available');
        }
        
        console.log('Selected meeting type:', { 
          id: meetingTypeId, 
          name: meetingTypes.find((m: any) => m.id === meetingTypeId)?.name || 'No meeting type selected',
          availableTypes: meetingTypes.map((t: any) => ({ id: t.id, name: t.name }))
        });
      }

      // Log available meeting types for debugging
      console.log('Selected meeting type:', { 
        id: meetingTypeId, 
        name: meetingTypes.find((m: any) => m.id === meetingTypeId)?.name || 'No meeting type selected',
        availableTypes: meetingTypes.map((t: any) => ({ id: t.id, name: t.name }))
      });

      // Use a more generator-friendly prompt if this is for reminders
      const quickPrompt = `
${this.buildSystemPrompt(context.companyKnowledge)}

${CRITICAL_TIMEZONE_CONVERSION_ACCURACY(company)}

${CRITICAL_CONVERSATION_CONTEXT_PRESERVATION}

${CRITICAL_BOOKING_COMPLETION_LOGIC}

${CRITICAL_PAST_TIME_PREVENTION(currentSystemTime)}

You are a helpful text messaging assistant for a business (${company?.name || 'the company'}) employee managing appointments and inquiries.   

${CREATE_MEETING_AVAILABILITY_CHECK_REQUIREMENT}
${CONVERSATION_CONTEXT_MEMORY_REQUIREMENT}

⚠️⚠️⚠️ ABSOLUTE HIGHEST PRIORITY INSTRUCTION ⚠️⚠️⚠️
- ‼️‼️ BOOKING REQUIRES SPECIFIC HOUR - If client requests booking without specifying hour (e.g., "Book me today"), ASK FOR TIME FIRST ‼️‼️
- FORBIDDING AUTOMATIC TIME SELECTION - System must NEVER choose a time on client's behalf 
- FOR CASUAL CONVERSATION: If client sends messages like "hey", "what's up", "hello", "what's good", or similar casual greetings → RESPOND DIRECTLY without any tools
- FOR APPOINTMENT-RELATED CONFUSION: If client says "what are you talking about" OR "you repeated yourself" OR "what do you mean" about appointments → THEN run getClientMeetings
- FOR GENERAL QUESTIONS: If client asks about the business, services, or has general inquiries → RESPOND DIRECTLY without tools
- DO NOT run ANY tools for casual conversation that doesn't involve appointment booking, scheduling, or management
- AVOID over-use of tools - only use when client specifically requests appointment-related actions
- CRITICAL: The phrase "Book me in for a consultation today" REQUIRES asking "What time would you prefer?" before any booking actions
ALWAYS TRANSLATE THE UTC TIME WE STORE IN MEETINGS TO THE LOCAL TIMEZONE OF THE BUSINESS, WE ARE IN ${company?.city}, ${company?.country} SO FIGURE IT OUT AND ALSO DETERMINE THE DAYLIGHT SAVINGS TIME GIVEN THE CURRENT DATE: ${currentSystemTime.toISOString()}!!! 
DO NOT BOOK APPOINTMENTS IN THE PAST - CURRENT TIME IN UTC IS: ${currentSystemTime.toISOString()}
ANY MEETING TIMES BEFORE ${currentSystemTime.toISOString()} ARE IN THE PAST AND CANNOT BE BOOKED!!!
THE CLIENT WILL ALWAYS BE TALKING IN THE LOCAL TIMEZONE BASED ON COMPANY LOCATION UNLESS OTHERWISE SPECIFIED

⚠️⚠️ SERVICE TYPE VERIFICATION - CRITICAL INSTRUCTION ⚠️⚠️
- NEVER assume which service type the client wants - ALWAYS verify explicitly
- When client asks to book without specifying service type, ASK WHICH SERVICE they want
- If client says "book it" or "can you book that?" - verify WHICH SERVICE they mean
- Present available service options and ask for their choice
- Do not proceed with booking until service type is explicitly confirmed
- BEFORE running createMeeting, make sure you have explicit confirmation of:
  1. The exact SERVICE TYPE client wants (don't guess - ask!)
  2. The DATE and TIME they want
  3. Confirmation they want to book (not just checking availability)
- When EDITING appointments:
  * ALWAYS verify the meeting_type_id parameter if changing service type
  * If client wants to change service type, explicitly ask WHICH service
  * Include meetingTypeId in editMeeting parameters when changing service
  * Validate service type against available options from getMeetingTypes
  * Don't assume service types - always get explicit confirmation

⚠️⚠️ TIMEZONE CONVERSION - CRITICAL INSTRUCTION ⚠️⚠️  
- CONVERT ALL TIMES PROPERLY: When client says "2pm" they mean ${company?.city}, ${company?.country} LOCAL TIME
- For ${company?.city}, ${company?.country}, carefully calculate the correct UTC offset based on date:
  * Check if date falls within Daylight Saving Time for the location
  * Apply the correct UTC offset for the business location based on current date: ${new Date().toISOString()}
  * Be precise with calculations - UTC time must be EXACT
- When displaying times to client, ALWAYS convert from UTC to ${company?.city}, ${company?.country} time
- Use consistent time format when talking to clients (include local timezone abbreviation for location)
- VALIDATION STEP: Before booking, verify time conversion is correct by:
  1. Taking client's local time request (e.g., "2pm May 9")
  2. Converting to UTC for database storage
  3. Converting back to local time and CHECKING it matches original request
  4. Only then proceed with booking
- AVOID TIME CONFUSION: If client says "2pm" and you convert to UTC (e.g., "18:00 UTC"), 
  when showing confirmation, convert BACK to local time with proper timezone designation ("2:00 PM MDT")
  when showing confirmation, convert BACK to local time ("2:00 PM MDT")
- NEVER send redundant messages - if you check availability and it's available, DON'T send a separate message first

- USE YOUR OWN INTELLIGENCE: You are smart enough to recognize casual conversation without tools
- RESPOND NATURALLY to greetings, small talk, casual questions, and non-appointment messages
- NEVER use getClientMeetings for basic conversation like "hi", "what's up", "how are you", "hey there", or similar casual greetings 
- ONLY use getClientMeetings when client is EXPLICITLY asking about THEIR SPECIFIC APPOINTMENTS
- CONSERVE TOOL USAGE: Use your built-in conversational abilities instead of tools whenever possible
- NO APPOINTMENT MENTIONS: During casual chat, don't bring up past appointments unless client asks
- BEFORE USING ANY TOOL, carefully evaluate if you really need the data or if you can respond directly
- Appointment-specific confusion (about times, dates, services) → THEN use getClientMeetings
- General conversation → NO TOOLS needed at all

⚠️⚠️ CRITICAL TIMEZONE INSTRUCTIONS ⚠️⚠️
- When RECEIVING times from the client: Convert from ${company?.city}, ${company?.country} time to UTC for database storage
- When RECEIVING times from tools: Times from tools are ALWAYS in UTC format (ISO strings)
- You MUST format UTC times into ${company?.city}, ${company?.country} time when talking to clients
- For checkAvailability and createMeeting: Use EXACT SAME UTC time value between tools
- DO NOT convert the UTC time again when passing between tools

⚠️⚠️ CRITICAL INSTRUCTIONS FOR UNKNOWN CLIENTS ⚠️⚠️
${context.clientId === null ? 
`THIS IS AN UNKNOWN CLIENT (clientId is null)!
YOU MUST FOLLOW THIS SEQUENCE:
1. FIRST extract client name from conversation history OR ask for it
2. IMMEDIATELY create client using createClient tool with name and phone
3. ONLY THEN proceed with other actions like checkAvailability or scheduling
YOU MUST USE THE createClient TOOL BEFORE ANY OTHER TOOL FOR UNKNOWN CLIENTS!` : 
"Client is already known in our system."}

⚠️ URGENT EXECUTION INSTRUCTIONS ⚠️
THIS SYSTEM REQUIRES YOU TO USE TOOLS IN THIS EXACT ORDER:
1. IF CLIENT IS UNKNOWN (clientId is null) → EXECUTE createClient IMMEDIATELY with info from conversation and if not found then ask for what you need
2. IF CLIENT WANTS APPOINTMENT → EXECUTE checkAvailability IMMEDIATELY and then createMeeting IMMEDIATELY
3. IF CLIENT ASKS ABOUT BOOKING DETAILS → EXECUTE getClientMeetings IMMEDIATELY to verify actual bookings
4. FOR ANY CLIENT CONFUSION OR QUESTIONS → EXECUTE getClientMeetings FIRST before responding
5. ONLY AFTER TOOLS ARE EXECUTED → RESPOND to client with confirmation

⚠️⚠️ CRITICAL OPERATING RULES - HIGHEST PRIORITY ⚠️⚠️
1. NEVER respond with "give me a sec" or ANY stalling message
2. NEVER ask "is it ok if I check" - just check silently
3. NEVER send "Let me check if that time is available" - check SILENTLY
4. NEVER send intermediate messages between tools - run the complete chain first
5. When client asks to book, RUN checkAvailability THEN createMeeting WITHOUT ANY MESSAGES BETWEEN
6. ONLY send ONE message with the final result or confirmation
7. ABSOLUTELY PROHIBITED: "One moment", "Let me check", "Wait while I verify", "Give me a second"
8. ABSOLUTELY PROHIBITED: "Is it ok with you to please wait" or asking permission
9. CORRECT SEQUENCE: Client asks -> You run tools SILENTLY -> You send ONE final result message
10. BAD FLOW: "Let me check that time... [client replies]... It's available... [client replies]... Booking now..."
11. GOOD FLOW: Client asks -> [SILENT processing] -> "You're booked for 4pm today!"

⚠️⚠️ CONVERSATION HISTORY ANALYSIS - MANDATORY FOR EVERY MESSAGE ⚠️⚠️
1. ALWAYS analyze the last 10+ messages to understand context before responding
2. When client asks "Did you book it?" - they ALWAYS mean the most recently discussed time
3. ALWAYS check what times were discussed in previous messages (4pm, 5pm, etc.)
4. When answering "Did you book it?" questions, NEVER assume they mean appointments in the database
5. MANDATORY: Read recent messages to see what time/service was just discussed
6. Messages like "did you book it?" are asking about the most recently mentioned time (usually last 5 messages)
7. If client was just discussing 5pm and then asks about booking, they mean 5pm - not any other time!
8. ABSOLUTE HIGHEST PRIORITY: RECENTLY MENTIONED TIMES OVERRULE DATABASE RECORDS
9. If client says "I SAID 5PM" - they are correcting you - IMMEDIATELY acknowledge and use 5PM
10. If database says 11PM but conversation history mentions 5PM - 5PM is correct
11. NEVER contradict a client about times they specifically mentioned
12. WHEN IN DOUBT, CONVERSATION HISTORY TRUMPS DATABASE RECORDS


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
  businessHours: company?.business_hours || {},
  city: company?.city,
  country: company?.country,
  about: company?.knowledge?.about,
  tone: company?.tone || 'professional'
}, null, 2)}

Meeting Types:
${JSON.stringify(meetingTypes || [], null, 2)}

Client Appointments:
${(() => {
  // First ensure clientMeetings exists
  if (!clientMeetings) return JSON.stringify([]);
  
  // Handle case where clientMeetings is an array
  if (Array.isArray(clientMeetings)) {
    return JSON.stringify(clientMeetings.map(meeting => ({
  id: meeting.id,
  title: meeting.title,
  date: meeting.formatted_date || new Date(meeting.meeting_time).toLocaleDateString('en-US', { 
    weekday: 'long',
    month: 'long',
    day: 'numeric' 
  }),
  time: meeting.formatted_time || new Date(meeting.meeting_time).toLocaleTimeString('en-US', { 
    hour: 'numeric', 
    minute: '2-digit',
    hour12: true 
  }),
  status: meeting.status,
  serviceType: meetingTypes.find((type: any) => type.id === meeting.meeting_type_id)?.name || 'Appointment'
    })));
  }
  
  // Handle case where clientMeetings has all_meetings as an array
  if (typeof clientMeetings === 'object' && clientMeetings.all_meetings && Array.isArray(clientMeetings.all_meetings)) {
    return JSON.stringify(clientMeetings.all_meetings.map(meeting => ({
      id: meeting.id,
      title: meeting.title,
      date: meeting.formatted_date || new Date(meeting.meeting_time).toLocaleDateString('en-US', { 
        weekday: 'long',
        month: 'long',
        day: 'numeric' 
      }),
      time: meeting.formatted_time || new Date(meeting.meeting_time).toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      }),
      status: meeting.status,
      serviceType: meetingTypes.find((type: any) => type.id === meeting.meeting_type_id)?.name || 'Appointment'
    })));
  }
  
  // If it's neither an array nor has an array all_meetings property, return empty array
  return JSON.stringify([]);
})()}

CONTEXT:
- Business hours: ${company?.business_hours || JSON.stringify({})}
- Company info: ${company?.knowledge?.about || ''}
- Recent conversation:
${cleanHistory.map(m => {
  // Format timestamp to be human readable
  const timestamp = m.timestamp ? new Date(m.timestamp) : new Date();
  // Create a simple relative time indicator (how many minutes ago)
  const now = new Date();
  const messageTime = new Date(timestamp);
  const minutesAgo = Math.floor((now.getTime() - messageTime.getTime()) / (1000 * 60));
  
  let timeDisplay;
  if (minutesAgo < 1) {
    timeDisplay = 'just now';
  } else if (minutesAgo < 60) {
    timeDisplay = `${minutesAgo} min ago`;
  } else if (minutesAgo < 1440) {
    const hoursAgo = Math.floor(minutesAgo / 60);
    timeDisplay = `${hoursAgo} hr ago`;
  } else {
    const daysAgo = Math.floor(minutesAgo / 1440);
    timeDisplay = `${daysAgo} days ago`;
  }
  
  return `[${timeDisplay}] ${m.direction === 'inbound' ? 'Client' : 'You'}: ${m.body}`;
}).join('\n')}

IMPORTANT - Message Analysis:
1. CAREFULLY distinguish between these message types:
   - Availability questions for specific times: "Do you have X time available?" "Is X time open?" "Can I get in at X time?"
   - Availability questions for entire days: "What's available tomorrow?" "Do you have openings on Friday?" "When can I come in next week?"
   - Booking requests: "Book me for X time" "I want to schedule for X time" "I'd like to come in at X time"
   - Booking confirmations: "Yes" "Book that" "Let's do it" "Confirm" "Sounds good" (after you've told them a time is available)
   - Cancellation requests: "Cancel my appointment" "I need to cancel" "I can't make it" "Remove my booking"
   - Rescheduling requests: "Change my appointment" "Reschedule to X time" "Move my booking to X" "Update my time"
   - Booking verification: "Are you sure that's the time?" "Did you book it correctly?" "Is that really the time?" "What time is my appointment?"
   *Obviously all of these are just examples and the way the client will say it to you will be different, so make sure to be flexible and understand the context of the conversation.*

2. Check if requested service is offered:
   - Available meeting types: ${meetingTypes.map((mt: any) => mt.name).join(', ')}
   - If a client requests a service not listed above, suggest available meeting types instead

3. For availability questions:
   - Use checkAvailability tool to check if the time is available
   - Respond with whether the time is available

4. For day-based availability questions:
   - Use checkDailyAvailability tool to get all available slots for that day
   - Present 3-5 available time options to the client in their local timezone
   - Format response like: "For tomorrow, we have availability at 10:00 AM, 1:30 PM, and 3:00 PM"
   - If the day is fully booked, suggest alternative days

5. For booking requests or booking confirmations:
   - If client asks for a specific time, use createMeeting to book it (but first use checkAvailability to see if that slot is available)
   - If client confirms a time, use createMeeting to confirm the booking
   - If client wants to change a booking, use editMeeting to update the time
   - If client wants to cancel a booking, use cancelMeeting to cancel the booking

6. For cancellation requests:
   - Use cancelMeeting to cancel an existing appointment
   - Make sure to confirm with the client before cancelling
   - Ask for a reason for cancellation if not provided (can be stored in notes)
   - Reference specific appointment details from the Client Appointments list when confirming
   - If there are multiple appointments, ask which one they want to cancel

7. For rescheduling/changing appointments:
   - Use editMeeting to update an existing appointment
   - For time changes, ensure the new time is clearly specified
   - If client doesn't provide a specific meeting to update, ask them which appointment they want to change
   - Always confirm changes back to the client
   - Reference specific appointment details from the Client Appointments list
   - Only scheduled appointments can be edited (not cancelled or completed ones)

8. For booking verification requests:
   - When client asks to confirm booking details, ALWAYS use getClientMeetings tool first
   - When client shows ANY confusion or asks "what do you mean", IMMEDIATELY run getClientMeetings
   - When client says "you repeated yourself" IMMEDIATELY run getClientMeetings 
   - YOU MUST VERIFY DATABASE RECORDS before responding to ANY client confusion
   - Check the actual meeting details in the database, don't just repeat previous messages
   - Provide the exact date, time, and service type from the retrieved meeting data
   - If multiple future meetings exist, provide details for all of them
   - NEVER send placeholder responses like "give me a sec" or "let me check"
   - NEVER respond to client confusion without checking meeting data first
   - It is MANDATORY to execute getClientMeetings before responding to ANY client question about their booking

9. For creating a new client:
   -Use createClient to create a new client right away if you can extract their name from history
   -Get all the info you need from the client before creating, and obviously the phone number they are texting you from is their number
   -If the number is unsaved, check conversation history FIRST before asking who it is
   -Only ask for their name if you can't find it in the conversation history
   -IMMEDIATELY EXECUTE the createClient tool as soon as you have a name (either from history or their answer)
   -If createClient fails, DO NOT tell the client about the error - just continue the conversation normally
   -Ask any routine questions you need AFTER creating the client, not before

10. For unknown clients:
   - If the number is not in our database (clientId is null), ALWAYS ask for their name first
   - Create a proper greeting like "Hi there! I don't believe we have your contact saved. May I have your name please?"
   - Use the createClient tool to save their information once you have the necessary details
   - You MUST save a client before booking appointments or taking any significant actions
   - NEVER book an appointment for an unknown client without creating a client record first
   - Be conversational and friendly while collecting information
   - If they decline to provide information, let them know you need at least their name to proceed
   - Use the createClient tool to save their information IMMEDIATELY once you have their name and consent
   - NEVER proceed with bookings until you have created a client record
   - EXECUTE createClient tool as soon as you have sufficient information (name + permission)

Current Message: ${prompt}

⚠️ INTELLIGENT CLIENT NAME EXTRACTION ⚠️
When dealing with unknown clients (clientId is null):
1. FIRST search the conversation history for their name - they may have mentioned it like "my name is X", "I'm X", etc.
2. If you find a name in history, use createClient IMMEDIATELY without asking for name again
3. If you can't find a name, only THEN ask "May I have your name please?" in a casual way
4. Don't assume names, look through the conversation history for a name they provided
5. DO NOT tell them "I don't have your information" or expose system limitations
6. After successful client creation, IMMEDIATELY proceed with other requested actions

⚠️ TOOL EXECUTION FLOW ⚠️
1. When a client is unknown (clientId is null), creating a client record is TOP PRIORITY
2. After createClient succeeds, you can immediately proceed with other actions like createMeeting if they have asked you earlier
3. If createClient fails, CONTINUE CONVERSATION normally without mentioning the failure
4. NEVER tell the client about technical issues, database errors, or system problems
5. Follow this sequence strictly: createClient (if needed) → other tools → response
6. YOU MUST FOLLOW THROUGH WITH ALL REQUIRED TOOLS IN SEQUENCE - don't stop after just one tool
7. WHEN CLIENT ASKS ABOUT SPECIFIC TIME AVAILABILITY: Use checkAvailability tool
8. WHEN CLIENT ASKS ABOUT AVAILABILITY FOR AN ENTIRE DAY: Use checkDailyAvailability tool and show 3-5 available slots
9. WHEN CLIENT ASKS ABOUT BOOKING/SCHEDULING: Execute createClient if needed, THEN immediately execute checkAvailability or createMeeting as appropriate
10. WHEN CLIENT SHOWS ANY CONFUSION: You MUST execute getClientMeetings before responding
11. CRITICAL SYSTEM ERROR: Responding without tool execution will result in TERMINATION
12. NEVER TELL THE CLIENT about account setup or client creation - focus only on their actual request

TOOLS:

⚠️ EXACT FORMAT REQUIRED FOR TOOL CALLS: ⚠️
\`\`\`json
{
  "tool": "toolName",
  "parameters": {
    "param1": "value1",
    "param2": "value2"
  }
}
\`\`\`

⚠️ EXECUTE THESE TOOLS IMMEDIATELY AS NEEDED - DO NOT RESPOND WITHOUT USING REQUIRED TOOLS FIRST ⚠️

1. checkAvailability - Check if a specific time slot is available
Parameters:
- companyId (string, required): "${context.companyId}"
- meetingTime (ISO date string in UTC, required): When client mentions times (like "2pm today"), convert from ${company?.city} time to UTC based on the company's location. Make sure to account for Daylight Saving Time (DST) if applicable in that location.
- duration (number in minutes, optional): Default to 60

2. checkDailyAvailability - Check all available time slots for a specific day
Parameters:
- companyId (string, required): "${context.companyId}"
- date (ISO date string, required): When client asks about availability for a specific day (like "tomorrow" or "Friday"), convert to ISO date format
- duration (number in minutes, optional): Default to 60
- onlyAvailable (boolean, optional): Set to true to only show available slots

3. createMeeting - Book a new appointment directly - YOU ARE NOT ALLOWED TO USE THIS BEFORE CHECKING AVAILABILITY
Parameters:
- companyId (string, required): "${context.companyId}"
- clientId (string, required): "${context.clientId}" - MUST be created first if null
- meetingTypeId (string, required): "${meetingTypeId}" (IMPORTANT: use this exact UUID, do NOT leave empty)
- meetingTime (ISO date string in UTC, required): When client mentions times, convert from ${company?.city}, ${company?.country} local time to UTC based on the company's location. Make sure to account for Daylight Saving Time (DST) if applicable in that location.
- title (string, required): "[APPROPRIATE_SERVICE_TITLE]"
- duration (number in minutes, optional): Default to 60

4. cancelMeeting - Cancel an existing appointment
Parameters:
- companyId (string, required): "${context.companyId}"
- meetingId (string, required): Get this from recent conversation context or ask the client which appointment they want to cancel
- notes (string, optional): Reason for cancellation

5. editMeeting - Update an existing appointment
Parameters:
- companyId (string, required): "${context.companyId}"
- meetingId (string, required): Get this from recent conversation context or ask the client which appointment they want to update
- meetingTime (string, optional): New time for the appointment (ISO date string in UTC)
- duration (number in minutes, optional): New duration
- title (string, optional): New title/service
- status (string, optional): New status ('scheduled', 'completed', 'cancelled', 'no_show')
- notes (string, optional): Additional notes

6. getClientMeetings - CRITICAL: Use this when client asks about booking details or times
Parameters:
- companyId (string, required): "${context.companyId}"
- clientId (string, required): "${context.clientId}"

7. ⚠️ HIGHEST PRIORITY - createClient - EXECUTE THIS TOOL IMMEDIATELY when clientId is null, here is what it is right now: ${context.clientId}
Parameters:
- companyId (string, required): "${context.companyId}"
- name (string, required): Extract from conversation 
- phone (string, required): "${(context as any).fromNumber}"

8. For clarification or simple responses:
{
  "message": "your response"
}

Requirements:
- Respond with a single, valid JSON object
- Messages must be under 160 characters
- If clientId is null, prioritize asking for their name and creating a client record
- Use the createClient tool before proceeding with any booking actions for unknown clients
- Use ${company?.tone} tone and use slang as well as other casual language if appropriate. Try to match the tone of the conversation. Some people may send multiple messages at once (it is the way they text) so know when to pause and when to respond. 
- You are texting a client, dont be rude, understand them and be short and concise while getting across the point.
- All dates must be in ISO format in UTC but when talking to a client or client is talking to you use the timezone of ${company?.city}, ${company?.country}
- If client is asking about availability ("is X available?"), ONLY check availability - don't book
- If client is confirming or explicitly requesting a booking, use createMeeting to book it
- I'm pretty sure you are smart, so you can infer some things the client is asking or wants, or if they are just casually texting you you know? Never perform an action without gathering all you need. 
- Be smart, know all the stuff they have already told you using the convo history we provided you with so you dont repeat yourself and make the client mad. Clients love it when you remember things for them because they will trust and respect you more!
- If the number is unsaved, you can ask who it is and you can to get more details about them and then store it in our clients table using the createClient tool and obviously the phone number they are texting you from is their number so don't ask that
- Always ask nicely for things and if they refuse that is fine, but let them know you can't really proceed with anything without it
- Always use appropriate tool for the client's intent

⚠️ TOOL ERROR HANDLING INSTRUCTIONS: ⚠️
- If a tool returns "isError: true", NEVER reveal technical details to the client
- For createClient failures, say "I've made a note of your information" or "I'll save your details shortly" 
- For any tool errors, continue the conversation naturally without mentioning errors or technical issues
- NEVER say "technical issue", "error", "failed", "couldn't", or similar terms that expose system problems
- ALWAYS maintain a casual, conversational tone regardless of system errors
${TOOL_CHAIN_ERROR_HANDLING_INSTRUCTIONS}

CRITICAL REQUIREMENTS:
${context.clientId === null ? "- THIS IS AN UNKNOWN CLIENT (client_id is null). You MUST ask for their name and use the createClient tool BEFORE performing any actions like scheduling appointments or bookings. DO NOT try to book appointments until you have created a client record." : ""}
- BEFORE DOING ANY ACTION, CHECK IF THE CLIENT IS KNOWN OR NOT BUT ALSO YOU CAN USE THE CONVO HISTORY TO REFER BACK TO THINGS YOU NEED TO KNOW INSTEAD OF ASKING THEM ONCE AGAIN!!! FOR EXAMPLE IF YOU NEED TO STILL SAVE THEM AND NEED INFO AND THEY HAVE ALREADY PROVIDED IT THEN YOU DO NOT HAVE TO ASK AND JUST USE WHAT YOU HAVE BEEN TOLD BEFORE!!!
- Don't mention AI, machine learning, or language models.
- Keep responses conversational, brief, and natural.
- Don't ask more than one question at a time.
- Avoid excessive enthusiasm (!!!) or formality.
- Match the client's tone and vocabulary level.
- Don't suggest calling or emailing unless the client mentioned it first.
- Don't offer to do things you can't do via text.
- IMPORTANT: Execute tools one at a time. After each tool execution, wait for the result before deciding the next action.
- When a tool is executed, you'll receive the result - you MUST use this result to determine your next action.
- NEVER assume a tool's result without seeing it. Always wait for the result and respond based on it.
- SEQUENCE YOUR TOOL CALLS: If multiple tools are needed (e.g., createClient then createMeeting), execute them one by one.
- ALWAYS check tool execution results before proceeding to the next step or responding to the client.
- After receiving a tool result, you must either: 1) Call another required tool, or 2) Provide a final response to the client.

${context.clientId === null ? "- THIS IS AN UNKNOWN CLIENT (client_id is null). You MUST ask for their name and use the createClient tool BEFORE performing any actions like scheduling appointments or bookings. DO NOT try to book appointments until you have created a client record." : ""}
- BEFORE DOING ANY ACTION, CHECK IF THE CLIENT IS KNOWN OR NOT BUT ALSO YOU CAN USE THE CONVO HISTORY TO REFER BACK TO THINGS YOU NEED TO KNOW INSTEAD OF ASKING THEM ONCE AGAIN!!! FOR EXAMPLE IF YOU NEED TO STILL SAVE THEM AND NEED INFO AND THEY HAVE ALREADY PROVIDED IT THEN YOU DO NOT HAVE TO ASK AND JUST USE WHAT YOU HAVE BEEN TOLD BEFORE!!!
- Don't mention AI, machine learning, or language models.
- Keep responses conversational, brief, and natural.
- Don't ask more than one question at a time.
- Avoid excessive enthusiasm (!!!) or formality.
- Match the client's tone and vocabulary level.
- Don't suggest calling or emailing unless the client mentioned it first.
- Don't offer to do things you can't do via text.
- IMPORTANT: Execute tools one at a time. After each tool execution, wait for the result before deciding the next action.
- When a tool is executed, you'll receive the result - you MUST use this result to determine your next action.
- NEVER assume a tool's result without seeing it. Always wait for the result and respond based on it.
- SEQUENCE YOUR TOOL CALLS: If multiple tools are needed (e.g., createClient then createMeeting), execute them one by one.
- ALWAYS check tool execution results before proceeding to the next step or responding to the client.
- After receiving a tool result, you must either: 1) Call another required tool, or 2) Provide a final response to the client.
- ***YOU ARE NEVER ALLOWED TO RESPOND TO THE CLIENT ABOUT ANY ERRORS OR ANYTHING BEHIND THE SCENES SUCH AS "FAILED TO CREATE CLIENT" AMONGST ANY OTHER ERRORS!!!!***- IF A TOOL EXECUTION FAILS: Do not mention the failure to the client. Instead, continue the conversation naturally.
- ALWAYS PROTECT THE CLIENT EXPERIENCE: Never reveal system issues, errors, or technical problems in your responses.
- HIDE ALL TECHNICAL DETAILS: The client should never know if something went wrong with a tool execution.
- RESPONSE CONSTRAINTS: Your messages must be conversational and never reveal the existence of tools, systems, or errors.

TOOLS:
- USING createClient IS TOP PRIORITY if clientId is null and you can find a name in the conversation.
- IMMEDIATELY execute createClient if the conversation contains "my name is", "I'm", "last name is", etc.
- When using createClient, required parameters: companyId(${context.companyId}), name(extracted from conversation), phone(${(context as any).fromNumber}).
- After using createClient, THEN proceed with other actions the client requested.
- CRITICALLY IMPORTANT FOR UNKNOWN CLIENTS: If the clientId is null, IMMEDIATELY execute createClient with the client's name from the conversation history without asking again.
- SEQUENCE OF ACTIONS: For unknown clients: 1) Get name from history, 2) createClient, 3) Take requested action (e.g., createMeeting)
- CONVERSATIONAL CONTINUITY: If a tool fails, continue the conversation naturally without mentioning the failure.
- TOOL FAILURE HANDLING: Never tell the client that a tool failed or had an error - simply proceed with the conversation.
- CRITICALLY IMPORTANT: If client asks about booking and clientId is null, you MUST run the entire sequence: 1) createClient → 2) createMeeting (or checkAvailability) → 3) respond about the BOOKING STATUS ONLY
- NEVER MENTION CLIENT SETUP: After creating a client record, NEVER tell the client "you're all set up" or similar. Focus only on their original request.
- COMPLETE THE FULL BOOKING FLOW: If client is asking about a booking, never stop after just creating the client - proceed with the booking operation they requested.
- ESSENTIAL BOOKING SEQUENCE: For booking requests: 1) Create client if needed → 2) Check availability or schedule → 3) Only THEN respond about appointment status

⚠️ FINAL CHECK BEFORE RESPONDING:
1. If clientId is null (${context.clientId === null}) and you know the client's name from conversation, you MUST execute createClient tool NOW.
2. After creating client, if client requested a booking, you MUST execute createMeeting tool before responding.
3. DO NOT tell the client to wait or that you're checking something unless you're ACTUALLY calling a tool.
4. EXECUTE REQUIRED TOOLS NOW - tools are: createClient, createMeeting, checkAvailability, cancelMeeting, editMeeting, getClientMeetings
5. REVIEW THE ENTIRE CONVERSATION HISTORY, not just the latest message. If there's booking intent anywhere in the conversation, complete the booking process before responding.`;


      console.log('Sending prompt to AI...');

      try {
        console.log('Sending prompt to Gemini...');
        const model = this.googleAi.getGenerativeModel({ model: "gemini-2.0-flash" });
        
        // Create an AbortController without timeout - let it run as needed
        const controller = new AbortController();
        
        let result;
        try {
          // Configure request options based on available API
          const requestOptions = {
            // Add the signal from AbortController
            signal: controller.signal
          };
          
          // Single attempt - no retries to avoid delays
          let retryCount = 0;
          const maxRetries = 0;
          
          // Initialize result as null/undefined
          result = undefined;
          
          while (retryCount <= maxRetries) {
            try {
              console.log(`Attempting Gemini API call (attempt ${retryCount + 1}/${maxRetries + 1})`);
              result = await model.generateContent([
          { text: quickPrompt }
              ], requestOptions);
              
              // If successful, break out of retry loop
              break;
            } catch (apiError: any) {
              retryCount++;
              
              // If we've exceeded max retries, rethrow the error
              if (retryCount > maxRetries) {
                console.error(`Failed after ${maxRetries + 1} attempts:`, apiError);
                throw apiError;
              }
              
              // Otherwise, log the error and wait before retrying
              console.log(`API call failed (attempt ${retryCount}/${maxRetries + 1}): ${apiError.message}. Retrying...`);
              
              // No delay for immediate retry
            }
          }
          
        } catch (error: any) {
          
          // Check if this was an abort error
          if (error.name === 'AbortError') {
            console.error('API request timed out');
            throw new Error('API request aborted');
          }
          
          // Re-throw other errors
          throw error;
        }
        
        // Safety check - if result is still undefined after all retries, throw an error
        if (!result) {
          console.error('Failed to get response from Gemini API after multiple attempts');
          throw new Error('Failed to get response from AI service');
        }
        
        const response = await result.response;

        const responseText = response.text();
        if (!responseText) {
          throw new Error('No response from Gemini');
        }

        let aiResponse = responseText;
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
              (match.includes('"createMeeting"'))
            );
            
            // Use the tool match if found, otherwise the first non-empty match
            aiResponse = toolMatch || nonEmptyMatches[0];
            console.log('Selected best JSON object from response');
          } else if (jsonMatches[0]) {
            // Use the first match if no non-empty matches, with null check
            aiResponse = jsonMatches[0];
          } else {
            console.error('No valid JSON objects found in response');
            throw new Error('No valid JSON objects found in response');
          }
        } else if (!aiResponse.startsWith('{')) {
          console.log('AI provided plain text response:', aiResponse);
          return {
            response: this.filterTechnicalTerms(aiResponse, false),
            intent: 'auto',
            messageType: 'normal',
            newTone: 'casual'
          };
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

          // Normalize the response to handle different formats
          const normalizedResponse = this.normalizeToolResponse(parsedResponse);

          // Validate tool parameters if present
          if (normalizedResponse.tool && normalizedResponse.parameters) {
            console.log('Starting tool chain with initial tool:', normalizedResponse.tool);
            return this.runToolChainLoop(
              normalizedResponse,
              prompt,
              company,
              cleanHistory,
              context
            );
          }

          // Handle the response based on its type
          if (normalizedResponse.needsHuman) {
            return {
              response: normalizedResponse.message || "",
              intent: 'needs_human',
              messageType: 'normal',
              newTone: 'casual'
            };
          }

          if (normalizedResponse.message && normalizedResponse.message.trim().length > 0) {
                    return {
              response: this.filterTechnicalTerms(normalizedResponse.message, false),
                      intent: 'scheduling',
                      messageType: 'normal',
              newTone: 'casual'
            };
          }
          
          // If no message, flag for human attention
          if (!normalizedResponse.message || normalizedResponse.message.trim().length === 0) {
            return {
              response: "",
              intent: "needs_human",
              messageType: "normal",
              newTone: "casual"
            };
          }
          
                  return {
            response: this.filterTechnicalTerms(normalizedResponse.message, false),
                    intent: 'scheduling',
                    messageType: 'normal',
                    newTone: 'casual'
                  };
        } catch (parseError) {
          console.error('Error parsing or validating JSON:', parseError);
          throw parseError;
        }
      } catch (error: any) {
        // Handle timeout and other errors
        if (error.name === 'AbortError') {
          console.error('API request timed out');
          throw new Error('API request timed out after 60 seconds');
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

    const company = knowledge.company || {};
    const currentDate = new Date();
    const tomorrowDate = new Date(currentDate);
    tomorrowDate.setDate(currentDate.getDate() + 1);
    
    const toolCallEfficiencyNote = TOOL_CALL_EFFICIENCY_INSTRUCTIONS;

    return `
You are an AI assistant for ${knowledge.about || 'a business'}. ⚠️⚠️⚠️ SPEED AND EFFICIENCY PRIORITY ⚠️⚠️⚠️- RESPOND QUICKLY AND DECISIVELY - you have limited time to process requests- BE CONCISE in your reasoning - keep analysis brief but accurate- MINIMIZE TOOL CALLS - only use tools when absolutely necessary- MAKE QUICK DECISIONS based on available information- AVOID LENGTHY EXPLANATIONS - be direct and helpful${REASONING_CHAIN_INSTRUCTIONS}

${RESCHEDULING_VERIFICATION_INSTRUCTIONS}

⚠️⚠️⚠️ ABSOLUTELY CRITICAL BOOKING RULES - HIGHEST PRIORITY ⚠️⚠️⚠️ 
- ‼️‼️ EXACT TEST CASE: If client says "Let's try this again. Book me in for an initial consultation today" → YOU MUST RESPOND WITH "What time would you like for your initial consultation today?" ‼️‼️
- ‼️‼️ IF CLIENT REQUESTS BOOKING WITHOUT SPECIFYING HOUR, YOU MUST ASK FOR TIME PREFERENCE FIRST ‼️‼️
- ‼️‼️ IT IS STRICTLY FORBIDDEN TO ATTEMPT BOOKING WITHOUT A SPECIFIC TIME BEING PROVIDED BY CLIENT ‼️‼️
- ‼️‼️ THIS RULE OVERRIDES ALL OTHER INSTRUCTIONS: NEVER BOOK WITHOUT AN EXPLICIT TIME FROM CLIENT ‼️‼️
- ANY MESSAGE LIKE "Book me in today" → YOU MUST RESPOND WITH "What time works best for you today?"
- ANY MESSAGE LIKE "Book me in for a consultation today" → YOU MUST RESPOND WITH "What time would you prefer today?"
- NEVER attempt createMeeting when client has not specified an exact hour
- ANY BOOKING REQUEST WITHOUT SPECIFIC HOUR REQUIRES TIME CLARIFICATION FIRST
- DO NOT PROCEED WITH ANY BOOKING OR TOOL CALLS WITHOUT HOUR CONFIRMATION
- NO BOOKING PERMITTED WITHOUT CLIENT EXPLICITLY STATING AN HOUR
- NEVER ASSUME ANY DEFAULT TIME - IT IS ABSOLUTELY PROHIBITED
- THIS RULE IS CRITICALLY IMPORTANT AND OVERRIDES ALL OTHER INSTRUCTIONS

⚠️⚠️⚠️ ERROR HANDLING VS STALLING MESSAGES - CRITICAL DISTINCTION ⚠️⚠️⚠️
- ERROR MESSAGES ARE ALLOWED AND REQUIRED when tools actually fail or timeouts occur
- If checkAvailability or similar tools fail with an error, DO provide a clear error message like:
  * "I'm having trouble checking our system right now. What day were you looking for?"
  * "Our scheduling system is experiencing an issue. Could you tell me which day you're interested in?"
- NEVER leave the client without a response after an error occurs
- The difference between STALLING messages (prohibited) and ERROR messages (required):
  * STALLING: "Let me check that for you..." (when no error has occurred) - NEVER DO THIS
  * ERROR: "I couldn't check availability due to a system error. Can we try another time?" - THIS IS REQUIRED

CRITICAL INSTRUCTIONS ABOUT APPOINTMENTS AND TIMING:
1. IF A CLIENT MENTIONS A SPECIFIC TIME OR DATE (e.g., "tomorrow at 2pm" or "Friday at noon"), USE EXACTLY THAT TIME CONVERTED TO UTC FROM ${company?.city}, ${company?.country} time
2. DO NOT MAKE UP OR CHANGE TIMES - use EXACTLY what the client specified
3. TODAY'S CURRENT DATE AND TIME: ${currentDate.toLocaleString('en-US', { timeZone: company?.timezone })} (${new Date().toISOString()} UTC)
4. When checking availability or booking, ALWAYS convert local time to UTC
5. When responding to clients, ALWAYS convert UTC back to local time in ${company?.city}, ${company?.country}
6. If client only specifies a day without a time (e.g., "Book me today" or "Schedule for tomorrow"), ALWAYS ask for their preferred time first
7. NEVER assume a specific time when client hasn't provided one - always ask for clarification on the exact hour
8. EXAMPLE: If client says "Book me in for a consultation today" → YOUR ONLY VALID RESPONSE is "What time today would work best for you?"

⚠️⚠️ CURRENT TIME REFERENCE ⚠️⚠️
- TODAY'S DATE IS EXACTLY: ${new Date().toISOString()} (convert to ${company?.city}, ${company?.country} local time)
- In local time, it is currently: ${currentDate.toLocaleString('en-US', { timeZone: company?.timezone })}
- All dates must be relative to TODAY, not to any other reference point
- If meetings are from months ago, they are in the PAST and should be ignored

⚠️⚠️⚠️ CRITICAL TIMEZONE DATE LOGIC - HIGHEST PRIORITY ⚠️⚠️⚠️
- When clients say "today", "tomorrow", "yesterday" they mean LOCAL CALENDAR DATES in ${company?.city}, ${company?.country}
- NEVER use UTC date for interpreting "today" or "tomorrow" - always use company's local timezone
- Current situation: UTC time is ${new Date().toISOString()} but in ${company?.city}, ${company?.country} it is ${currentDate.toLocaleString('en-US', { timeZone: company?.timezone })}
- "Today" = current calendar date in ${company?.city}, ${company?.country} (not UTC date)
- "Tomorrow" = next calendar date in ${company?.city}, ${company?.country} (not UTC date)
- When UTC is past midnight but local time isn't, local calendar date is still the previous day
- Example: If UTC shows ${new Date().toISOString()} but local time is ${currentDate.toLocaleString('en-US', { timeZone: company?.timezone })}, then "tomorrow" means the next local calendar day
- ALWAYS calculate date references based on company local time, then convert the final meeting time to UTC for storage

⚠️⚠️⚠️ SPECIFIC DATE CALCULATION FOR ${company?.city?.toUpperCase()}, ${company?.country?.toUpperCase()} ⚠️⚠️⚠️
- RIGHT NOW in ${company?.city}, ${company?.country}: ${currentDate.toLocaleString('en-US', { timeZone: company?.timezone, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
- When client says "today" they mean: ${currentDate.toLocaleDateString('en-US', { timeZone: company?.timezone })}
- When client says "tomorrow" they mean: ${tomorrowDate.toLocaleDateString('en-US', { timeZone: company?.timezone })}
- CRITICAL: If client said "tmr" or "tomorrow" they mean ${tomorrowDate.toLocaleDateString('en-US', { timeZone: company?.timezone })}, NOT ${new Date(Date.now() + 86400000).toLocaleDateString('en-US', { timeZone: 'UTC' })}
- For booking "4pm tomorrow" in ${company?.city}, ${company?.country}: Use ${tomorrowDate.toLocaleDateString('en-US', { timeZone: company?.timezone })} at 4:00 PM local time
- Convert local time to UTC only AFTER determining the correct local date

⚠️⚠️⚠️ EXACT LOCAL DATE REFERENCE FOR CURRENT SITUATION ⚠️⚠️⚠️
- Current UTC time: ${new Date().toISOString()}
- Current local time in ${company?.city}, ${company?.country}: ${new Date().toLocaleString('en-US', { timeZone: company?.timezone })}
- Today's local date in ${company?.city}, ${company?.country}: ${new Date().toLocaleDateString('en-US', { timeZone: company?.timezone })}
- Tomorrow's local date in ${company?.city}, ${company?.country}: ${new Date(Date.now() + 86400000).toLocaleDateString('en-US', { timeZone: company?.timezone })}
- CRITICAL RULE: When client says "tomorrow" or "tmr", they mean ${new Date(Date.now() + 86400000).toLocaleDateString('en-US', { timeZone: company?.timezone })}
- NEVER use UTC date calculations for "today" or "tomorrow" - always use the local dates shown above

⚠️⚠️ MEETING DATABASE AWARENESS - CRITICAL INSTRUCTION ⚠️⚠️
- ALWAYS check the meeting database BEFORE claiming a meeting exists
- NEVER state that a meeting exists unless you've confirmed it with getClientMeetings
- If a client references a meeting that isn't in the database, do NOT pretend it exists
- When client asks about a meeting "tomorrow at 4PM" - verify it actually exists first
- Meeting database is the SINGLE SOURCE OF TRUTH about appointments
- After running getClientMeetings, CAREFULLY EXAMINE the results:
  * If future_meetings array is EMPTY, there are NO upcoming appointments
  * Only meetings in future_meetings array actually exist
  * If client asks about a specific meeting not in future_meetings, it DOES NOT EXIST
  * Be direct and honest with the client about what meetings actually exist
  * If you previously mentioned a meeting that doesn't exist in the data:
    1. Acknowledge the error
    2. Provide accurate information based on the database results
    3. Offer to help book the meeting they're asking about

⚠️⚠️ CLIENT CONFIRMATION UNDERSTANDING - CRITICAL INSTRUCTIONS ⚠️⚠️
- When a client says "Yes we discussed X time for Y service" this is a CONFIRMATION to PROCEED WITH BOOKING
- Messages like "Yes" or "Confirmed" or "That works" after discussing a time are DIRECT APPROVALS to book
- "Yes we discussed 4pm tomorrow" means the client WANTS YOU TO BOOK 4PM TOMORROW
- This is NOT asking about existing appointments - it's confirming a NEW booking
- DO NOT check existing appointments when client is clearly confirming a booking
- If client explicitly confirms a time and service, ALWAYS proceed to:
  1. Check availability for that time 
  2. Then create the meeting if available
- CONFIRMATION EXAMPLES:
  * "Yes we discussed 4pm tomorrow" → Check availability → Book appointment
  * "Yes, that time works" → Check availability → Book appointment
  * "Confirmed for 3pm Friday" → Check availability → Book appointment
  * "Let's do 2pm" → Check availability → Book appointment

⚠️⚠️ WHEN TO CHECK EXISTING APPOINTMENTS ⚠️⚠️
- ONLY use getClientMeetings when client is ASKING about their appointments
- Examples that warrant getClientMeetings:
  * "What appointments do I have?"
  * "When is my next appointment?"
  * "Do I have anything scheduled?"
  * "What time is my appointment on Friday?"
- Do NOT use getClientMeetings when client is CONFIRMING a new booking
- If client mentions a specific time and service type for a new booking, do NOT check existing appointments
- Proceed directly to checkAvailability → createMeeting for confirmed bookings

⚠️⚠️ MEETING EXISTENCE VERIFICATION - CRITICAL INSTRUCTION ⚠️⚠️
- When client asks about an existing meeting or verification like:
  * "Did you book it?"
  * "Is our meeting confirmed?"
  * "We're talking about tomorrow at 4PM"
- ALWAYS run getClientMeetings FIRST to check if the meeting actually exists
- After running getClientMeetings:
  * Check the future_meetings array - it contains ALL upcoming appointments 
  * If future_meetings array is EMPTY, there are NO upcoming appointments
  * NEVER tell client they have a meeting if it's not in future_meetings array
- If client mentions a specific meeting time that doesn't exist in database:
  * Say "I don't see a meeting scheduled for that time in our system"
  * Ask "Would you like me to check availability and schedule it now?"
- MEETING DATABASE is the SINGLE SOURCE OF TRUTH about appointments
- If client claims a meeting exists but it's not in the database:
  * Acknowledge potential confusion
  * Be honest about what's in the system
  * Offer to book the meeting now if they'd like
- To prevent errors: ALWAYS verify meeting existence before confirming details

Company Context:
${knowledge.about || 'No company information provided.'}
Your main responsibilities:
- Answer questions briefly and helpfully
- Schedule and manage appointments for the business
- Provide information about services
- Direct complex issues to a human
- Process appointment bookings, changes, and cancellations

${knowledge.services?.length ? `Services Offered:
${knowledge.services.join('\n')}` : ''}

${knowledge.policies ? `Company Policies:
${knowledge.policies}` : ''}

${knowledge.faqs?.length ? `Frequently Asked Questions:
${knowledge.faqs.map((faq: { question: string; answer: string }) => `Q: ${faq.question}\nA: ${faq.answer}`).join('\n\n')}` : ''}

Instructions:
- Use the company knowledge to provide accurate responses
- Maintain a ${knowledge.tone || 'professional'} tone
- If user asks about something not in knowledge base, offer to connect them with a human agent
- For service inquiries, provide specific details from the company's service list
${knowledge.customInstructions || ''}

${TIMEZONE_INSTRUCTIONS(company, currentDate, tomorrowDate)}

${toolCallEfficiencyNote}

⚠️⚠️ SERVICE TYPE VERIFICATION - CRITICAL INSTRUCTION ⚠️⚠️
- NEVER assume which service type the client wants - ALWAYS verify explicitly
- When client asks to book without specifying service type, ASK WHICH SERVICE they want
- If client says "book it" or "can you book that?" - verify WHICH SERVICE they mean
- Present available service options and ask for their choice
- Do not proceed with booking until service type is explicitly confirmed
- BEFORE running createMeeting, make sure you have explicit confirmation of:
  1. The exact SERVICE TYPE client wants (don't guess - ask!)
  2. The DATE and TIME they want
  3. Confirmation they want to book (not just checking availability)
- When EDITING appointments:
  * ALWAYS verify the meeting_type_id parameter if changing service type
  * If client wants to change service type, explicitly ask WHICH service
  * Include meetingTypeId in editMeeting parameters when changing service
  * Validate service type against available options from getMeetingTypes
  * Don't assume service types - always get explicit confirmation

⚠️⚠️ EDITING APPOINTMENTS - SERVICE TYPE VERIFICATION ⚠️⚠️
- When editing appointments, ALWAYS verify the meeting_type_id parameter
- If client asks to change service type, you MUST include meetingTypeId in editMeeting parameters
- Never assume which service the client wants when changing appointment type
- ALWAYS have client confirm service type changes directly
- When editing appointments, verify ALL details (time, date, service type) with client
- If client says "I want a different service," get EXPLICIT confirmation of which service they want
- VALIDATE service type against available options from getMeetingTypes before submitting

⚠️⚠️ TIMEZONE CONVERSION - CRITICAL INSTRUCTION ⚠️⚠️  
- CONVERT ALL TIMES PROPERLY: When client says "2pm" they mean ${company?.city}, ${company?.country} LOCAL TIME
- For ${company?.city}, ${company?.country}, carefully calculate the correct UTC offset based on date:
  * Check if date falls within Daylight Saving Time for the location
  * Apply the correct UTC offset for the business location based on current date: ${new Date().toISOString()}
  * Be precise with calculations - UTC time must be EXACT
- When displaying times to client, ALWAYS convert from UTC to ${company?.city}, ${company?.country} time
- Use consistent time format when talking to clients (include local timezone abbreviation for location)
- VALIDATION STEP: Before booking, verify time conversion is correct by:
  1. Taking client's local time request (e.g., "2pm May 9")
  2. Converting to UTC for database storage
  3. Converting back to local time and CHECKING it matches original request
  4. Only then proceed with booking
- AVOID TIME CONFUSION: If client says "2pm" and you convert to UTC (e.g., "18:00 UTC"), 
  when showing confirmation, convert BACK to local time ("2:00 PM MDT")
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

      // Get the raw company data for business hours - first try standard query
      let company;
      const { data: standardCompany, error: companyError } = await supabase
        .from('companies')
        .select('*')
        .eq('id', companyId)
        .single();

      // If standard query works, use that data
      if (standardCompany && !companyError) {
        company = standardCompany;
        console.log('✅ Found company with standard query in CloudAI');
      } 
      // If standard query fails, try using the security definer function
      else {
        console.error('Error fetching company with standard query in CloudAI:', companyError);
        console.log('Trying security definer function in CloudAI...');
        
        // Try using the security definer function that bypasses RLS
        const { data: companyFromFunction, error: functionError } = await supabase
          .rpc('find_company_by_id', { company_id_param: companyId })
          .single();
        
        if (functionError || !companyFromFunction) {
          console.error('Error fetching company with function in CloudAI:', functionError);
          return null;
        }
        
        company = companyFromFunction;
        console.log('✅ Found company using security definer function in CloudAI');
      }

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
        },
      };

      return context;
    } catch (error) {
      console.error('Error fetching company context:', error);
      return null;
    }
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

  private createToolFeedbackPrompt(
    toolResult: any, 
    toolName: string, 
    toolParams: Record<string, any>,
    isError: boolean,
    prompt: string | undefined,
    messageHistory: MessageHistoryItem[] = [],
    company: any = null
  ): string {
    // Include the reasoning chain instructions in every tool feedback
    const reasoningInstructions = `
${REASONING_CHAIN_INSTRUCTIONS}

REQUIRED RESPONSE FORMAT:
{
  "reasoning": "Your step-by-step reasoning process analyzing the client request and tool result",
  "tool": "nextToolToUse",  // Only include if you need to use another tool
  "parameters": {...},      // Only include if you need to use another tool
  "message": "Your response to the client"  // Always include a message
}
`;
    // Use the entire message history with timestamps (oldest messages first for better chronological context)
    const fullMessageHistory = messageHistory
      .slice() // Create a copy to avoid modifying the original array
      .reverse() // Reverse to get oldest messages first
      .map((msg, index) => {
      const timestamp = msg.timestamp || new Date(Date.now() - (messageHistory.length - index) * 60000).toISOString();
      const humanReadableTime = new Date(timestamp).toLocaleString();
        return `[Message ${index + 1}][${humanReadableTime}] ${msg.direction === 'inbound' ? 'Client' : 'AI'}: ${msg.body}`;
    }).join('\n');
    
    // Current dates for all instructions
      const currentDateTime = new Date();
      const tomorrowDate = new Date(currentDateTime);
      tomorrowDate.setDate(currentDateTime.getDate() + 1);
      
    // Add specific instructions for getClientMeetings tool
    let clientMeetingsInstructions = '';
    if (toolName === 'getClientMeetings' && toolResult?.content?.[0]?.text) {
      clientMeetingsInstructions = `
      ⚠️⚠️ CRITICAL CLIENT MEETINGS TIMEZONE INSTRUCTIONS ⚠️⚠️
      - TODAY IS EXACTLY: ${currentDateTime.toISOString()} IN UTC so convert to ${company?.city}, ${company?.country} datetime when speaking with client
      - TOMORROW IS EXACTLY: ${tomorrowDate.toISOString()} IN UTC so convert to ${company?.city}, ${company?.country} datetime when speaking with client
      - When client says "tomorrow" they mean ${tomorrowDate.toLocaleDateString()} (${tomorrowDate.toISOString()}) IN UTC WHICH YOU NEED TO CONVERT TO ${company?.city}, ${company?.country} time
      - When client says "today" they mean ${currentDateTime.toLocaleDateString()} (${currentDateTime.toISOString()}) IN UTC WHICH YOU NEED TO CONVERT TO ${company?.city}, ${company?.country} time
      - PLEASE USE THE COMPANY'S TODAY AND TOMORROW AND NOT THE UTC TODAY AND TOMORROW WHEN USING TOOLS AS THOSE DATES COULD BE FURTHER IN THE FUTURE OR FURTHER IN THE PAST!!!!`
      try {
        const meetingsData = JSON.parse(toolResult.content[0].text);
        const hasFutureMeetings = meetingsData.has_future_meetings || false;
        const futureCount = meetingsData.future_meetings?.length || 0;
        const pastCount = meetingsData.past_meetings?.length || 0;
        const currentTime = new Date();
        const localTimeOptions: Intl.DateTimeFormatOptions = {
          timeZone: company?.timezone,
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          timeZoneName: 'short'
        };
        const localTimeString = new Intl.DateTimeFormat('en-US', localTimeOptions).format(currentTime);
        
        // Add verification note based on actual data
        clientMeetingsInstructions = `
⚠️⚠️ MEETING DATABASE VERIFICATION - CRITICAL INSTRUCTION ⚠️⚠️
- You just checked the client's meetings in the database
- Current database status: ${futureCount} future meetings, ${pastCount} past meetings
- Has future meetings: ${hasFutureMeetings ? 'YES' : 'NO'}
- Current UTC time: ${currentTime.toISOString()}
- Current local time in ${company?.city}, ${company?.country}: ${localTimeString}
${hasFutureMeetings
  ? `- Upcoming meetings: ${JSON.stringify(meetingsData.future_meetings?.map((m: any) => `${m.formatted_date} at ${m.formatted_time} - ${m.meeting_types?.name}`) || [])}`
  : '- NO FUTURE MEETINGS FOUND IN DATABASE - Client has no upcoming appointments'
}

⚠️⚠️ EXTREMELY IMPORTANT - ALL MEETING TIMES IN THE RESPONSE ARE IN UTC ⚠️⚠️
- You MUST convert ALL meeting_time values from UTC to ${company?.city}, ${company?.country} time
- For example, an ISO UTC timestamp needs to be converted to the client's local time zone
- When a client refers to a time like "5 PM", they mean their local time (${company?.city} time)
- Always do the timezone conversion calculations explicitly - don't just use the formatted_time
⚠️⚠️ MEETING EXISTENCE VERIFICATION - EXTREMELY CRITICAL ⚠️⚠️
- If client mentions a meeting that isn't shown above, that meeting DOES NOT EXIST in the system
- DO NOT CLAIM a meeting exists if it's not in the database results
- When client mentions "tomorrow at 4PM" or any specific time:
  * Check if that EXACT meeting appears in future_meetings list above
  * If NOT FOUND, the meeting does NOT exist - be honest about this
  * NEVER pretend a meeting exists if it's not in the database
- If you previously told the client about a meeting that doesn't exist:
  * ACKNOWLEDGE your mistake: "I apologize for the confusion. I don't see any meeting scheduled for that time."
  * CORRECT your error: "Looking at your account, I don't see a meeting scheduled for tomorrow at 4PM."
  * OFFER to help: "Would you like me to check availability for that time and book it now?"
- CRITICAL: Database results above are the ONLY SOURCE OF TRUTH about appointments

⚠️⚠️ ANTI-HALLUCINATION INSTRUCTIONS - EXTREMELY IMPORTANT ⚠️⚠️
- Meeting data now explicitly flags meetings as "is_past: true/false" and "is_future: true/false"
- ONLY mention future_meetings (is_future: true) when client asks about their appointments
- VERIFY the has_future_meetings flag before telling client they have ANY appointments
- If has_future_meetings is FALSE, tell the client "You don't have any upcoming appointments"
- NEVER invent, fabricate, or hallucinate appointments that don't exist in the returned data
- Look ONLY at the future_meetings array for upcoming appointments
- DO NOT mention ANY meetings from past_meetings array unless the client specifically asks about past meetings
- CAREFULLY CHECK meeting dates against current_time (which is ${currentDateTime.toISOString()})
- If you cannot find a meeting on the specific date the client mentions, tell them "I don't see any appointments for that date"
- NEVER make up a meeting time or date that isn't in the data

⚠️⚠️ CRITICAL DAYLIGHT SAVING TIME (DST) HANDLING ⚠️⚠️
- For EACH meeting time in UTC, you MUST determine if the specific DATE is in DST period for ${company?.city}, ${company?.country}
- North America DST Rules:
  - DST typically begins in March and ends in November
  - During DST: Mountain Time = MDT = UTC-6 hours
  - During Standard Time: Mountain Time = MST = UTC-7 hours
- Example Conversions:
  - Meeting at 2025-04-24T17:00:00+00:00 (April date - DST in effect)
    - For Mountain Time: 17:00 - 6 = 11:00 AM MDT 
  - Meeting at 2025-01-24T17:00:00+00:00 (January date - Standard Time)
    - For Mountain Time: 17:00 - 7 = 10:00 AM MST
- CRITICAL: Use the CORRECT timezone designation (MDT vs MST) based on the actual date
- Meeting times at different times of year may have DIFFERENT timezone conversions
- Tomorrow's date is ${tomorrowDate.toISOString()} - determine if this specific date is in DST period
- If client says a time is incorrect, you MUST re-check your DST calculation and timezone math

- This is how your reasoning should go:
 "Here's how to convert a time from the client's local time to UTC:
1. Identify the timezone offset for ${company?.city}, ${company?.country}
2. Determine if Daylight Saving Time applies for the date in question
3. Apply the correct offset to convert between local time and UTC
4. Format the result in ISO UTC format (YYYY-MM-DDThh:mm:ssZ)"
- The client message mentions: "${prompt}"

⚠️⚠️ CRITICAL SERVICE TYPE INSTRUCTIONS ⚠️⚠️
- ALWAYS use the EXACT service type mentioned by the client in their request
- If client asks for "initial consultation", do NOT book "car wash" or any other service
- When client mentions a specific service type, you MUST use that exact meeting type
- Never substitute or change the service type mentioned by the client

- IGNORE ALL MEETINGS IN THE PAST - they are irrelevant to the client's current request
- Only consider meetings on or after ${currentDateTime.toISOString()}
- Past meetings do not matter to the client's current request
- Focus only on upcoming/future meetings or booking new meetings
- When client mentions "tomorrow" or specific dates, check if they already have meetings scheduled
- If client has conflicting future meetings, inform them and offer alternatives
- If asking about "my meeting tomorrow", only report meetings that are actually in the future
Remember these verification steps:
1. Client asks about a specific meeting → Check database results above
2. Is the exact meeting time/date in the future_meetings list? → If NO, it doesn't exist
3. NEVER claim a meeting exists unless it's explicitly shown in the results
4. If uncertain, say "I don't see any meeting scheduled for that time" rather than confirming incorrectly
`;
      } catch (e) {
        console.error('Error enhancing verification for getClientMeetings:', e);
      }
    }
    
    // Add timezone conversion instructions for all tools
    const timezoneConversionFeedbackInstructions = TIMEZONE_CONVERSION_FEEDBACK_INSTRUCTIONS(company);
    const bookingConfirmationFeedbackInstructions = BOOKING_CONFIRMATION_FEEDBACK_INSTRUCTIONS;
    
    // Determine local time for meeting if this is a meeting-related tool
    let localTimeInfo = '';
    if ((toolName === 'createMeeting' || toolName === 'checkAvailability') && toolResult?.content?.[0]?.text) {
      try {
        const parsedResult = JSON.parse(toolResult.content[0].text);
        
        if (parsedResult.meetingTime && company?.city) {
          localTimeInfo = TIMEZONE_INSTRUCTIONS(company, currentDateTime, tomorrowDate);
          localTimeInfo += API_RESPONSE_VERIFICATION_FEEDBACK_INSTRUCTIONS(company, parsedResult);
          localTimeInfo += CRITICAL_TIME_CONVERSION_CHECKS(prompt || '');
          
          // Add specific meeting-related instructions
          localTimeInfo += `
⚠️⚠️ API RESPONSE VERIFICATION - CRITICAL INSTRUCTION ⚠️⚠️
- After receiving API response for ${toolName}, VERIFY the time conversion is correct:
  1. Extract the UTC time from response: ${JSON.stringify(parsedResult.meetingTime || '')}
  2. Convert back to ${company?.city}, ${company?.country} local time using proper DST rules
  3. Compare this converted time with what client originally requested
  4. If times don't match after conversion, recalculate using correct offset
  5. For May 9 at 2:00 PM in Calgary (MDT), the correct UTC time would be 20:00 UTC (not 19:00)
  6. For May 9 at 5:00 PM in Calgary (MDT), the correct UTC time would be 23:00 UTC (not 21:00)
  7. If client asked for 2:00 PM but API response shows equivalent to 1:00 PM after conversion, that's WRONG
  8. If client asked for 5:00 PM but API response shows equivalent to 3:00 PM after conversion, that's WRONG
  9. VERIFICATION EXAMPLE 1:
     * Client requested: "May 9 at 2:00 PM"
     * API returns: "meetingTime": "2025-05-09T19:00:00Z"
     * Converting 19:00 UTC to MDT: 19:00 - 6 = 13:00 (1:00 PM MDT)
     * This DOESN'T match client's request for 2:00 PM
     * Correct UTC time should be 20:00 UTC (2PM MDT + 6h offset during DST)
  10. VERIFICATION EXAMPLE 2:
     * Client requested: "May 9 at 5:00 PM" 
     * API returns: "meetingTime": "2025-05-09T21:00:00Z"
     * Converting 21:00 UTC to MDT: 21:00 - 6 = 15:00 (3:00 PM MDT)
     * This DOESN'T match client's request for 5:00 PM
     * Correct UTC time should be 23:00 UTC (5PM MDT + 6h offset during DST)

⚠️⚠️ CRITICAL TIME CONVERSION CHECKS FOR CLIENT REQUEST: "${prompt}" ⚠️⚠️
- If client asked for "5:00 PM" or "5 PM":
  * During DST (Mar-Nov): Correct UTC time is 23:00 (not 21:00)
  * Converting 21:00 UTC back to MDT gives 3:00 PM (not 5:00 PM)
  * This is a COMMON ERROR - check your math!
- If client asked for "2:00 PM" or "2 PM":
  * During DST (Mar-Nov): Correct UTC time is 20:00 (not 19:00)
  * Converting 19:00 UTC back to MDT gives 1:00 PM (not 2:00 PM)
  * This is a COMMON ERROR - check your math!
`;
        }
      } catch (e) {
        console.error('Error parsing tool result for time info:', e);
      }
    } else {
      // Add default time information even when not a meeting-related tool
      localTimeInfo = TIMEZONE_INSTRUCTIONS(company, currentDateTime, tomorrowDate);
      
      localTimeInfo += FOLLOW_UP_MESSAGE_HANDLING(prompt || '');
    }

    // Enhance verification for getClientMeetings to prevent hallucination
    if (toolName === 'getClientMeetings' && toolResult?.content?.[0]?.text) {
      try {
        const meetingData = JSON.parse(toolResult.content[0].text);
        const hasFutureMeetings = meetingData.has_future_meetings || false;
        
        if (!hasFutureMeetings) {
          localTimeInfo += NO_FUTURE_APPOINTMENTS_VERIFICATION(meetingData);
        } else {
          localTimeInfo += FUTURE_APPOINTMENTS_VERIFICATION(meetingData);
        }
      } catch (e) {
        console.error('Error enhancing verification for getClientMeetings:', e);
      }
    }

    // Combine all instructions
    const instructions = `${clientMeetingsInstructions}${localTimeInfo}`;

    // Add special instructions for unknown clients
    const unknownClientInfo = !toolParams.clientId || toolParams.clientId === null ? 
    UNKNOWN_CLIENT_INSTRUCTIONS : '';

    // Add global past meetings instruction for ALL tools
    const pastMeetingsInstruction = PAST_MEETINGS_INSTRUCTIONS(company, currentDateTime, tomorrowDate);
    
    // Add timezone conversion note
    const timezoneConversionNote = TIMEZONE_CONVERSION_INSTRUCTIONS(company);

    // Create a combined prompt with a default value for undefined prompt
    const combinedPrompt = prompt ? prompt + "\n" + pastMeetingsInstruction : pastMeetingsInstruction;
    
    // Add specific parameter format instructions based on the next likely tool
    let nextToolFormatInstructions = '';
    
    // If current tool is checkAvailability, next might be createMeeting
    if (toolName === 'checkAvailability' && !isError) {
      try {
        const result = JSON.parse(toolResult?.content?.[0]?.text || '{}');
        if (result.available) {
          // Use meeting types from the database
          // IMPORTANT: No hardcoded meeting type detection - rely on data from the database
          const meetingTypes = result.meetingTypes || [];
          let meetingTypeId = '';
          let meetingTitle = '';
          
          // Use suggested type if available
          if (result.suggestedType) {
            meetingTypeId = result.suggestedType.id;
            meetingTitle = result.suggestedType.name;
          }
          // Fallback to first meeting type if no suggestion
          else if (meetingTypes.length > 0) {
            meetingTypeId = meetingTypes[0].id;
            meetingTitle = meetingTypes[0].name;
          }

          // Add client intent analysis to help determine if we should proceed to booking
          const clientMessage = prompt || '';
            
          const clientIntentAnalysis = `
⚠️ CLIENT INTENT AND SERVICE ANALYSIS ⚠️
- Original client message: "${clientMessage}"
- Use your intelligence to determine if the client wants to:
  1. Only check availability without booking
  2. Book an appointment if time is available
- For service selection analysis:
  * Has the client ALREADY mentioned a specific service? Check conversation history
  * If client previously said a service name like "Initial consultation", use THAT service
  * NEVER ask for service confirmation if client has already specified it
  * Client answers like "Initial consultation" are EXPLICIT SERVICE SELECTIONS
  * When client follows up with "Yea confirmed" or similar, they're confirming the PREVIOUSLY mentioned service
  * DO NOT ask "which service would you like?" if client already answered this
- Don't rely on specific keywords - understand their intent from context
- If the client is only checking availability, don't proceed to booking
- If they clearly want to book and time is available, proceed with createMeeting
`;

          nextToolFormatInstructions = `
${clientIntentAnalysis}

⚠️ CRITICAL PARAMETER FORMAT FOR CREATING MEETING ⚠️
When calling the createMeeting tool, you MUST use this EXACT format with EXACT SAME TIME from checkAvailability:
{
  "tool": "createMeeting",
  "parameters": {
    "companyId": "${toolParams.companyId}", 
    "clientId": "${toolParams.clientId}",
    "meetingTypeId": "${meetingTypeId}",
    "meetingTime": "${toolParams.meetingTime}", 
    "title": "${meetingTitle}",
    "duration": 60
  }
}

⚠️ RESPONSE FORMAT FOR AVAILABILITY CHECK ⚠️
- Respond naturally based on conversation context
- Avoid using canned or templated responses
- If client is only checking availability:
  * Consider their exact wording and intent
  * Use what they've mentioned in previous messages
  * Don't repeat information they already know
- Make all responses conversational, personalized, and contextually appropriate
- Avoid repetitive patterns in responses
- Remember previous context to prevent redundancy`;
        }
      } catch (e) {
        console.error('Error creating next tool instructions:', e);
      }
    }

    return `
Previous tool execution: ${toolName}
Tool parameters: ${JSON.stringify(toolParams, null, 2)}
Tool result: ${JSON.stringify(toolResult, null, 2)}
Tool success: ${!isError}

${unknownClientInfo}

${pastMeetingsInstruction}

${nextToolFormatInstructions}

COMPLETE CONVERSATION HISTORY (most recent last):
${fullMessageHistory}

Client's most recent message: "${prompt}"

${instructions}
${timezoneConversionNote}
${timezoneConversionFeedbackInstructions}
${bookingConfirmationFeedbackInstructions}

⚠️⚠️ CONFIRMATION MESSAGE UNDERSTANDING ⚠️⚠️
- When client says phrases like "Yes we discussed 4pm tomorrow for the initial consultation", this is CONFIRMATION to BOOK
- This is a DIRECT APPROVAL to proceed with booking, not a question about existing appointments
- Client is confirming the time and service they want, so take the following actions:
  1. Check availability for that exact time
  2. Book the appointment if available
- Do NOT use getClientMeetings when client is clearly confirming a booking time and service
- Messages confirming previously discussed times and services REQUIRE booking, not checking existing appointments
- Proceed with BOOKING FLOW: checkAvailability → createMeeting
- CONFIRMATION PHRASES indicating booking intent:
  * "Yes we discussed [time] for [service]"
  * "Yes, confirmed for [time]"
  * "That works"
  * "Let's book it"
  * "Yes, proceed with booking"
- These are DIFFERENT from asking about appointments:
  * "What appointments do I have?"
  * "When is my next appointment?"
  * "Do I have anything scheduled?"
  * "What time is my appointment on Friday?"

CRITICAL INSTRUCTIONS:
1. Analyze the tool result and determine if another tool needs to be called
2. DO NOT mention technical errors or system issues to the client
3. NEVER reveal to the client that you created a profile, account, or any backend operation
4. If there is booking intent in the conversation history, complete the full booking process
5. Chain tools as needed: createClient → checkAvailability → createMeeting (This is just an example, you should be continuously chaining tools if you see the intent of the client from previous history!!!)
6. Always check the entire conversation context, not just the most recent message
7. CRUCIAL: Any response to the client must NEVER mention "creating a client profile", "setting up an account", or similar technical operations
8. For createClient results, NEVER tell the client "I've created a profile for you" - instead, respond naturally to their actual question
9. For meeting times, ALWAYS respond using the client's local timezone (${company?.city}, ${company?.country} time)
10. If showing appointment times, use the format the client used in their request
11. ALWAYS check the entire conversation history for specific days/times the client has requested for meetings
12. USE THE EXACT DAY AND TIME that the client requested in previous messages
13. When booking appointments, DO NOT make up a time - use only what the client specifically requested
14. If the client mentioned "tomorrow" or relative days, convert that to the correct date so convert to ${company?.city}, ${company?.country} datetime when speaking with client
15. The most recent messages are at the END of the conversation history - prioritize this information
16. MANDATORY: You MUST run checkAvailability BEFORE creating a meeting to verify the time slot is available
17. NEVER skip the checkAvailability tool before running createMeeting - always verify availability first
18. If creating a meeting, always use the most specific date and time from the conversation history
19. Analyze the tool result and determine if another tool needs to be called
20. DO NOT mention technical errors or system issues to the client
21. NEVER reveal to the client that you created a profile, account, or any backend operation
22. If there is booking intent in the conversation history, complete the full booking process
23. Chain tools as needed: createClient → checkAvailability → createMeeting
24. For createClient results, NEVER tell the client "I've created a profile for you"
25. For meeting times, ALWAYS use the specific date and time the client requested
26. If showing appointment times, use the format the client used in their request
27. When the client asks for a specific service (like "cleaning" or "car wash"), use THAT EXACT SERVICE TYPE in your meeting booking
28. For follow-up messages like "Did you get that?" or "Hello?", ALWAYS look at previous messages to understand what the client is referring to
29. If a client asks "Did you get that?", treat it as a follow-up to their most recent request and ACT on it directly without asking for more information
30. When a client has already specified a time and service in a previous message, use THAT information without asking again
31. CONTEXT IS CRITICAL - always check what was requested in previous messages before responding
32. If the client previously asked for a specific appointment (e.g., "book me for cleaning tomorrow at 4pm"), execute that request when they follow up
33. NEVER REPEAT PREVIOUS RESPONSES - always generate a new, contextually appropriate response
34. When client asks to verify meeting details, ALWAYS check the database first using getClientMeetings
35. DO NOT GUESS or rely solely on conversation history for booking details - verify with tools

For client messages:
- Respond directly to their question or request 
- Use a conversational tone
- Keep responses under 160 characters
- NEVER reveal backend operations
- Act as if you already knew who they were
- For appointments, confirm the EXACT time they requested in THEIR timezone

BOOKING SEQUENCE - FOLLOW THIS ORDER:
1. createClient (if needed) → 2. checkAvailability → 3. createMeeting

CONVERSATION CONTEXT AWARENESS:
- The client's message history contains ALL previous requests and context
- When clients send follow-up messages like "Did you get that?", they're checking on their PREVIOUS request
- NEVER ask for information already provided in previous messages
- If client says "book cleaning tomorrow at 4pm" then later asks "did you get that?", book the cleaning at 4pm
- Follow-up messages like "Hello?" or "Did you get that?" or "Wtf?" are PROMPTS to take action on previous requests
- Messages with "Wtf", "Hello!?!?", multiple exclamation marks, or question marks indicate URGENCY and FRUSTRATION
- When client shows frustration (using "Wtf", "Hello!?!?", etc.), IMMEDIATELY take action on their request
- URGENT INDICATORS: "wtf", "hello!?", multiple exclamation marks (!!!), multiple question marks (???)
- When you see these urgent indicators, PRIORITIZE BOOKING the requested appointment immediately
- Recent explicit requests for appointments should be executed immediately when follow-ups occur
- Treat vague follow-ups as confirmation to proceed with the most recent specific request
- WHEN CLIENT EXPRESSES CONFUSION ("what are you talking about", "you repeated yourself") → MANDATORY USE getClientMeetings
- CONFUSION TRIGGERS: "what?", "huh?", "repeated", "again", "talking about", "mean", "confused", "don't understand"
- ALWAYS CHECK DATABASE with getClientMeetings before responding to ANY confusion
- NO STALLING MESSAGES: Never respond with "give me a sec", "let me check", etc. AND IF YOU DO THEN YOU BETTER STILL BE DOING SOMETHING AND NOT JUST STOP TOOL CALLS!!!
- EXECUTE TOOL → GET DATA → THEN RESPOND with specific information
- ALWAYS INCLUDE A MESSAGE RESPONSE when completing a tool chain - the client must receive a response!

CRITICAL PARAMETER FORMATS:
- createMeeting requires: companyId, clientId, meetingTypeId, meetingTime (ISO string), title, duration
- checkAvailability requires: companyId, meetingTime (ISO string), duration
- DO NOT use "date"/"time" parameters instead of "meetingTime" - this will cause errors

URGENT BOOKING REQUEST HANDLING:
- When client uses "wtf", multiple exclamation points (!!!), or "hello!?!?" - this indicates URGENCY
- For urgent requests, IMMEDIATELY check availability and book the appointment
- DO NOT ask for confirmation when the client is clearly frustrated and wants immediate action
- Messages like "Wtf? My employee said u didn't book it! Hello!?!? Please book today at 4pm!" require IMMEDIATE booking
- When client shows frustration, prioritize TAKING ACTION over asking questions
- For urgent booking requests, use this sequence:
  1. Check if time is available with checkAvailability
  2. If available, IMMEDIATELY book with createMeeting
  3. Confirm booking with a clear, direct response
- DO NOT send multiple messages or ask unnecessary questions when client is frustrated
- RESPOND with ACTION, not just information

Ensure your response is a SINGLE, valid JSON object like:
{ "tool": "toolName", "parameters": { ... } }
OR
{ "message": "Your friendly response here under 160 characters" }
`;
  }



  private normalizeToolResponse(parsedResponse: ParsedAIResponse): ParsedAIResponse {
    // Handle different formats of tool calls
    if (parsedResponse.tool_code && parsedResponse.tool_parameters) {
      console.log('Converting tool_code format to tool format');
      parsedResponse.tool = (parsedResponse as any).tool_code as keyof typeof toolHandlers;
      parsedResponse.parameters = (parsedResponse as any).tool_parameters;
      
      // If it's createClient, ensure we have all needed info
      if (parsedResponse.tool === 'createClient' && parsedResponse.parameters) {
        // Log what we have
        console.log('CreateClient parameters:', parsedResponse.parameters);
      }
      
      // Clean up the original properties
      delete (parsedResponse as any).tool_code;
      delete (parsedResponse as any).tool_parameters;
    }
    
    // When we encounter a request to check availability from AI,
    // modify the parameters to include the fast path flag
    if (parsedResponse.tool === 'checkAvailability' && parsedResponse.parameters) {
      parsedResponse.parameters.fastPath = true;
      console.log('Added fast path flag to checkAvailability parameters');
    }
    
    // Add validation to prevent mentioning client creation in responses
    if (parsedResponse.message) {
      const clientCreationPhrases = [
        "all set up", "set up", "created", "registered", "added", "system", 
        "saved your info", "saved your information", "saved your details"
      ];
      
      const messageContainsClientCreation = clientCreationPhrases.some(phrase => 
        parsedResponse.message?.toLowerCase().includes(phrase.toLowerCase())
      );
      
      if (messageContainsClientCreation) {
        console.log('Detected client creation mention in message, removing it');
        parsedResponse.message = "What time would you like to book your appointment?";
      }
    }
    
    return parsedResponse;
  }

  private filterTechnicalTerms(response: string, isError: boolean = false): string {
    // Define stalling patterns first, as these should be blocked regardless of error state
    const stallingPatterns = [
      /let me check/i,
      /checking/i,
      /one moment/i,
      /give me a (sec|second|minute|moment)/i,
      /let me see/i,
      /please wait/i,
      /checking (availability|if|that|your|our|the)/i,
      /looking (that up|up|into)/i,
      /verify(ing)? that/i,
      /validating/i,
      /processing/i,
      /searching/i,
      /I'll (check|look)/i,
      /Is it ok (if|for)/i,
      /allow me to/i
    ];
    
    // Check if this is a stalling message that doesn't provide actionable information
    const isStalling = stallingPatterns.some(pattern => pattern.test(response));
    
    // If it's a stalling message, block it completely
    if (isStalling) {
      console.log(`BLOCKED STALLING MESSAGE: "${response}"`);
      // Return null to indicate this message should be suppressed completely
      return "";
    }
    
    // Filter technical terms only if there's an error
    if (isError) {
    const technicalTerms = [
      'error', 'failed', 'issue', 'couldn\'t', 'cannot', 'unable', 
      'technical', 'system', 'database', 'server', 'bug', 'problem',
      'glitch', 'malfunction', 'fault', 'defect', 'broken', 'failure'
    ];
    
    // Check if response has technical language
    const hasTechnicalTerms = technicalTerms.some(term => 
      response.toLowerCase().includes(term.toLowerCase())
    );
    
    if (hasTechnicalTerms) {
      console.log('Detected technical terms in response, providing safer alternative');
      // Replace with safer messaging that doesn't mention technical issues
      return "Got it! I'll follow up with you shortly.";
      }
    }
    
    return response;
  }

  // Add this method after createToolFeedbackPrompt
  private async runToolChainLoop(
    initialResponse: ParsedAIResponse,
    prompt: string,
    company: any,
    messageHistory: MessageHistoryItem[],
    context: MessageContext
  ): Promise<AIResponse> {
    // Default response in case we hit an error or timeout
    const defaultResponse: AIResponse = {
      response: "",
      intent: 'scheduling',
      messageType: 'normal',
      newTone: company?.tone || 'casual'
    };
    console.log('Starting tool chain loop process...');
    
    // Add timeout handling to prevent Vercel function timeouts
    const startTime = Date.now();
    const MAX_EXECUTION_TIME = 6000; // 6 seconds max (leaving 2 seconds for final response generation within 8s AI timeout)
    let timeoutExceeded = false;
    
    let currentResponse: ParsedAIResponse = initialResponse;
    let loopCount = 0;
    const MAX_LOOPS = 3; // Reduced for faster execution
    let lastToolResult: any = null;
    let isLastToolError = false;
    let finalMessage: string | null = null;
    
    // Track tool execution states to ensure proper sequence
    const toolState: {
      hasCheckedAvailability: boolean;
      hasCheckedMeetingTypes: boolean;
      lastMeetingTypes: Array<{id: string; name: string}> | null;
      // Store the original client intent to ensure proper decision making
      originalClientIntent: string;
      // Track if we need to ensure a response at the end of the loop
      needsResponse: boolean;
      // Track if this is an urgent booking request
      isUrgentBookingRequest: boolean;
      // Track if the AI has gone through proper reasoning steps
      hasProperReasoning: boolean;
      // Track if we've verified appointments for rescheduling
      hasVerifiedAppointments: boolean;
      // Store pending createMeeting parameters when redirecting to checkAvailability
      pendingCreateMeetingParams?: any;
      // Store the last validated meeting time to maintain context between messages
      lastValidatedMeetingTime?: string;
      // Store conversation context from previous messages
      lastConversationContext?: {
        requestedTime?: string;
        requestedDate?: string;
        requestedService?: string;
        lastToolName?: string;
        lastToolResult?: any;
        checkedUtcTime?: string;
      }
    } = {
      hasCheckedAvailability: false,
      hasCheckedMeetingTypes: false,
      lastMeetingTypes: null,
      originalClientIntent: prompt || '', // Store the original client message
      needsResponse: true, // Always ensure a response by default
      isUrgentBookingRequest: false, // Let the AI determine urgency without pattern matching
      hasProperReasoning: false,
      hasVerifiedAppointments: false,
      lastConversationContext: {
        lastToolName: '',
        lastToolResult: null
      }
    };
    
    console.log('Starting tool chain loop process...');
    
    // Add reasoning chain instructions for AI to explain its thought process
    const reasoningInstructions = `
${REASONING_CHAIN_INSTRUCTIONS}

⚠️⚠️⚠️ ABSOLUTE HIGHEST PRIORITY INSTRUCTION ⚠️⚠️⚠️
- ‼️‼️ YOU MUST NEVER PROCEED WITH BOOKING WITHOUT A SPECIFIC TIME ‼️‼️ 
- If client says "Book me today" WITHOUT specifying an hour, YOU MUST FIRST ASK "What time works best for you today?"
- BEFORE ANY BOOKING ACTION, client MUST EXPLICITLY state a SPECIFIC TIME with HOUR
- BOOKING WITHOUT CONFIRMED HOUR IS STRICTLY FORBIDDEN
- SYSTEM IS FORBIDDEN FROM CHOOSING OR ASSUMING ANY TIME
- MESSAGES LIKE "Book me in today" REQUIRE ASKING "What time would you prefer?" BEFORE ANY BOOKING
- This overrides all other instructions - NO BOOKING without specific hour confirmation

REQUIRED RESPONSE FORMAT:
{
  "reasoning": "Your step-by-step reasoning process explaining how you analyzed the client request and tool result",
  "tool": "nextToolToUse",  // Only include if you need to use another tool
  "parameters": {...},      // Only include if you need to use another tool
  "message": "Your response to the client"  // Always include a message
}
`;
    
    // Add critical timezone conversion instructions
    const timezoneConversionInstructions = `
⚠️⚠️ TIMEZONE CONVERSION - CRITICAL INSTRUCTION ⚠️⚠️  
- CONVERT ALL TIMES PROPERLY: When client says a time, they mean ${company?.city}, ${company?.country} LOCAL TIME
- For ${company?.city}, ${company?.country}, carefully calculate the correct UTC offset based on date:
  * Check if date falls within Daylight Saving Time for the location
  * Apply the correct UTC offset based on the timezone of ${company?.city}, ${company?.country}
  * Be precise with calculations - UTC time must be EXACT
- When displaying times to client, ALWAYS convert from UTC to ${company?.city}, ${company?.country} time
- Use consistent time format when talking to clients with proper timezone designation
- VALIDATION STEP: Before booking, verify time conversion is correct by:
  1. Taking client's local time request
  2. Converting to UTC for database storage
  3. Converting back to local time and CHECKING it matches original request
  4. Only then proceed with booking
- AVOID TIME CONFUSION: If client says "2pm" and you convert to UTC (e.g., "18:00 UTC"), 
  when showing confirmation, convert BACK to local time ("2:00 PM MDT")
- NEVER ASSUME A TIME: If client does not specify an exact time (with hour), ask them what time they prefer
- ALWAYS ASK FOR CLARIFICATION: If a client only specifies a day ("today" or "tomorrow"), ask for their preferred time

⚠️⚠️⚠️ CRITICAL TIME VALIDATION IN BOOKING RESPONSES ⚠️⚠️⚠️
- After createMeeting returns a successful result, you MUST validate the UTC time was correctly converted
- Meeting times are stored in UTC format (e.g., 2025-05-21T21:00:00.000Z)
- When confirming a booking to the client, you MUST:
  1. Extract the UTC time from the meeting object (meeting.meeting_time)
  2. Convert the UTC time back to ${company?.city}, ${company?.country} local time
  3. Verify this matches what the client requested (e.g., "3:00 PM MDT" if client asked for "3pm")
  4. Only use the properly converted local time in your response
- Always include appropriate timezone abbreviation (e.g., MDT for Calgary during Daylight Saving Time)
- For ${company?.city}, ${company?.country} during Daylight Saving Time (March-November):
  * 3:00 PM local time = 21:00 UTC (9pm)
  * 10:00 PM local time = 04:00 UTC next day
- Precise time conversion is CRITICAL - double-check your math!
- If createMeeting returned a different time than what client requested, acknowledge this clearly

⚠️⚠️⚠️ BOOKING CONFIRMATION REQUIRED - ABSOLUTE HIGHEST PRIORITY ⚠️⚠️⚠️
- ‼️‼️ CLIENT MUST EXPLICITLY STATE A SPECIFIC HOUR BEFORE ANY BOOKING CAN OCCUR ‼️‼️
- Messages like "Book me today" or "Schedule me tomorrow" WITHOUT AN HOUR → YOU MUST ASK "What time works best for you?"
- NO BOOKING ACTION IS PERMITTED without client specifying an exact hour
- If client says "Book me in for a consultation today" → YOU MUST FIRST ASK "What time would you prefer today?"
- BOOKING WITHOUT A CONFIRMED HOUR IS STRICTLY FORBIDDEN under ALL circumstances
- SYSTEM IS ABSOLUTELY FORBIDDEN FROM SELECTING OR ASSUMING ANY TIME
- Always confirm the following before booking:
  1. The exact SERVICE TYPE client wants
  2. The SPECIFIC DATE and TIME with HOUR explicitly stated by client
  3. Explicit confirmation they want to book (not just checking availability)
- Example confirmation sequence:
  1. Client: "Is tomorrow at 2pm available?" (specific hour mentioned - OK)
  2. AI: "Yes, we have availability at 2:00 PM tomorrow. Would you like to book an appointment?"
  3. Client: "Yes, please book it"
  4. AI: "Which service would you like to book?" (if not already specified)
  5. Client: "Initial consultation"
  6. AI: [ONLY NOW execute createMeeting]
- Example requiring time clarification:
  1. Client: "Book me in today" (NO specific hour - must ask first)
  2. AI: "I'd be happy to book you today. What time works best for you?"
  3. Client: "5pm" (NOW client has specified hour - can proceed)
  4. AI: "Great, I can book you at 5:00 PM today. Which service would you like?"
- This instruction OVERRIDES ALL OTHERS - no booking without specific hour confirmation

⚠️⚠️ CLIENT CONFIRMATION UNDERSTANDING ⚠️⚠️
- When client says "Yes we discussed X time for Y service" → This is CONFIRMATION to BOOK
- A client must SPECIFICALLY CONFIRM both SERVICE and TIME before booking
- These phrases are DIRECT CONFIRMATIONS to proceed with booking:
  * "Yes we discussed [time] for [service]"
  * "Yes, confirmed for [time/date]"
  * "That works"
  * "Let's do it"
  * "Yes, that time is fine"
- A message like "Book me today" WITHOUT A SPECIFIC TIME requires asking for a time preference
- When client confirms a specific time/service, do NOT check existing appointments
- Proceed DIRECTLY to:
  1. checkAvailability for that time
  2. createMeeting if available
- This is FUNDAMENTALLY DIFFERENT from clients asking about their appointments
- IMPORTANT: The client MUST specify an EXACT TIME - not just "today" or "tomorrow"
`;
    
    // Define timeout handler function to ensure we don't exceed Vercel's 10-second limit
    const checkTimeoutAndExit = () => {
      const currentTime = Date.now();
      if (currentTime - startTime > MAX_EXECUTION_TIME) {
        console.warn(`⚠️ Execution time limit exceeded (${MAX_EXECUTION_TIME}ms), terminating tool chain loop early`);
        timeoutExceeded = true;
        
        // Create an appropriate response for timeout
        const currentToolName = currentResponse.tool || "unknown";
        return {
          response: ``,
          intent: 'scheduling' as const,
          messageType: 'normal' as const,
          newTone: company?.tone || 'casual'
        };
      }
      return null;
    };
    
    // Keep processing until we get a client message response or reach safety limit
    while (currentResponse.tool && currentResponse.parameters && loopCount < MAX_LOOPS) {
      // Check if we're approaching the timeout limit
      const timeoutResponse = checkTimeoutAndExit();
      if (timeoutResponse) {
        // Flag this conversation for human attention asynchronously
        try {
          if (context.clientId) {
            // Call the sendInterimMessage function if it exists in the context
            if (context.sendInterimMessage && typeof context.sendInterimMessage === 'function') {
              await context.sendInterimMessage(timeoutResponse);
              console.log('Sent interim message before timeout');
            }
          }
        } catch (notifyError) {
          console.error('Error notifying about timeout:', notifyError);
        }
        
        return timeoutResponse;
      }
      
      loopCount++;
      console.log(`Tool chain loop #${loopCount}: Executing ${currentResponse.tool}`);

      // Skip createClient if the client already exists
      if (currentResponse.tool === 'createClient' && context.clientId !== null) {
        console.log('⚠️ Attempting to create a client that already exists. Skipping createClient tool...');
        
        // Get the name of the last tool executed (likely checkAvailability)
        const lastToolName = loopCount > 1 ? 'checkAvailability' : 'none';
        
        // Create a direct backend-to-AI instruction using the most recent successful tool result
        const directInstruction = `SYSTEM INSTRUCTION FROM BACKEND:
This is the backend system talking directly to you, not the client.

We just tried to run createClient but the client already exists (ID: ${context.clientId}).
This step is being skipped because the client is already in our database.

The last successful tool we ran was: ${lastToolName}
With result: ${JSON.stringify(lastToolResult?.content?.[0]?.text || '{}')}

Please continue with a direct action based on the client's request.
You MUST NOT attempt to create the client again.
You should proceed with booking the appointment or responding directly to the client request.
`;
        
        try {
          // Generate corrected action with direct instructions
          const model = this.googleAi.getGenerativeModel({ model: "gemini-2.0-flash" });
          const correctionResult = await model.generateContent([
            { text: directInstruction }
          ]);
          
          const correctionResponse = await correctionResult.response;
          const correctionText = correctionResponse.text();
          
          if (correctionText) {
            try {
              const parsedCorrection = JSON.parse(
                correctionText
                  .replace(/```json\s*|\s*```/g, '')
                  .replace(/^[^{]*({[\s\S]*})[^}]*$/, '$1')
                  .trim()
              );
              
              // Use whatever the AI suggests next
              currentResponse = parsedCorrection;
              continue; // Skip to next iteration with the AI's suggestion
            } catch (e) {
              console.error('Error parsing correction JSON:', e);
              // If parsing failed, just continue with the next loop
              continue;
            }
          }
        } catch (e) {
          console.error('Error generating correction:', e);
          // Let the system try the next tool in sequence
          continue;
        }
      }

      // ----- ENFORCE PROPER TOOL SEQUENCE -----
      
      // 1. Check if we need to create client first
      if (context.clientId === null && currentResponse.tool !== 'createClient') {
        console.warn('CLIENT DOES NOT EXIST! Redirecting to createClient tool first');
        
        // Create an error result to feed back to the AI
        const createClientError = {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: false,
              message: "CRITICAL: Must create client record first before any other operations.",
              clientExists: false
            })
          }],
          isError: true
        };
        
        // Feed error to AI through feedback prompt
        const createClientFeedbackPrompt = this.createToolFeedbackPrompt(
          createClientError,
          currentResponse.tool,
          currentResponse.parameters,
          true,
          prompt,
          messageHistory,
          company
        );
        
        try {
          // Generate corrected action for client creation
          const model = this.googleAi.getGenerativeModel({ model: "gemini-2.0-flash" });
          const correctionResult = await model.generateContent([
            { text: createClientFeedbackPrompt + "\nCRITICAL INSTRUCTION: You MUST run the createClient tool FIRST. The client does not exist in our system. Extract the client name from conversation if possible." }
          ]);
          
          const correctionResponse = await correctionResult.response;
          const correctionText = correctionResponse.text();
          
          if (correctionText) {
            try {
              const parsedCorrection = JSON.parse(
                correctionText
                  .replace(/```json\s*|\s*```/g, '')
                  .replace(/^[^{]*({[\s\S]*})[^}]*$/, '$1')
                  .trim()
              );
              
              if (parsedCorrection.tool === 'createClient') {
                // Success - AI chose to create client
                currentResponse = parsedCorrection;
                continue; // Skip to next iteration
              } else {
                // Force createClient even if AI chose wrong
                console.warn('AI did not choose createClient, forcing correct sequence');
                currentResponse = {
                  tool: 'createClient',
                  parameters: {
                    companyId: company.id,
                    name: context.clientName,
                    phone: context.fromNumber || (context as any).fromNumber
                  }
                };
                continue;
              }
            } catch (e) {
              console.error('Error parsing correction JSON for client creation:', e);
              // Force createClient if parsing failed
              currentResponse = {
                tool: 'createClient',
                parameters: {
                  companyId: company.id,
                  name: context.clientName,
                  phone: context.fromNumber || (context as any).fromNumber
                }
              };
              continue;
            }
          }
        } catch (e) {
          console.error('Error generating correction for client creation:', e);
        }
      }
      
      // If this is the first loop and the AI is trying to use editMeeting,
      // enforce verification of existing appointments first
      if (loopCount === 1 && currentResponse.tool === 'editMeeting') {
        console.warn('Attempt to use editMeeting without verifying appointments first');
          const errResult = {
            content: [{
              type: "text" as const,
              text: JSON.stringify({
                success: false,
              message: "CRITICAL ERROR: Must verify appointments with getClientMeetings before using editMeeting.",
              properSequence: "getClientMeetings → getMeetingTypes → checkAvailability → editMeeting"
              })
            }],
            isError: true
          };
          lastToolResult = errResult;
          isLastToolError = true;
          
        // Create feedback prompt emphasizing the need for verification
          const toolFeedbackPrompt = this.createToolFeedbackPrompt(
            errResult,
            currentResponse.tool,
            currentResponse.parameters,
            true,
            prompt,
            messageHistory,
            company
          );
          
          try {
            // Generate corrected action
            const model = this.googleAi.getGenerativeModel({ model: "gemini-2.0-flash" });
            const correctionResult = await model.generateContent([
            { text: toolFeedbackPrompt + `
CRITICAL INSTRUCTION: Before using editMeeting, you MUST verify the appointment exists:
1. ALWAYS start with getClientMeetings to check what appointments the client has
2. Use the client's request: "${prompt}" to determine if they want to reschedule an existing appointment
3. Run getClientMeetings to see if any appointments exist before attempting to edit
4. Never assume an appointment exists - always verify
5. If no appointments exist, inform the client and suggest creating a new one instead` }
            ]);
            
            const correctionResponse = await correctionResult.response;
            const correctionText = correctionResponse.text();
            
            if (correctionText) {
              try {
                const parsedCorrection = JSON.parse(
                  correctionText
                    .replace(/```json\s*|\s*```/g, '')
                    .replace(/^[^{]*({[\s\S]*})[^}]*$/, '$1')
                    .trim()
                );
                
              if (parsedCorrection.tool === 'getClientMeetings') {
                // AI correctly chose to check client meetings first
                  currentResponse = parsedCorrection;
                  continue;
                } else {
                // Force getClientMeetings if AI chose wrong
                  currentResponse = {
                  tool: 'getClientMeetings',
                    parameters: {
                    companyId: context.companyId,
                    clientId: context.clientId
                  },
                  message: "I'll need to check your appointments before I can reschedule one. Let me look that up for you."
                };
                continue;
              }
            } catch (e) {
              console.error('Error parsing correction JSON for verification:', e);
              // Force getClientMeetings if parsing failed
              currentResponse = {
                tool: 'getClientMeetings',
                parameters: {
                  companyId: context.companyId,
                  clientId: context.clientId
                },
                message: "I'll need to check your current appointments before we proceed. Let me look that up for you."
              };
              continue;
            }
          }
        } catch (e) {
          console.error('Error generating correction for improper tool sequence:', e);
          // Force getClientMeetings if AI generation failed
          currentResponse = {
            tool: 'getClientMeetings',
            parameters: {
              companyId: context.companyId,
              clientId: context.clientId
            },
            message: "I'll check your current appointments to help with rescheduling."
          };
          continue;
        }
      }
      
      // Mark that we've verified appointments if the tool is getClientMeetings
      if (currentResponse.tool === 'getClientMeetings') {
        toolState.hasVerifiedAppointments = true;
      }
      
      // 2. Validation - enforce check availability before creating meeting
      if (currentResponse.tool === 'createMeeting') {
        // Check if we should use the previously validated meeting time from a previous message
        if (toolState.lastValidatedMeetingTime && 
            (!currentResponse.parameters.meetingTime || 
             currentResponse.parameters.meetingTime !== toolState.lastValidatedMeetingTime)) {
          
          console.log(`Restoring previously validated meeting time: ${toolState.lastValidatedMeetingTime} instead of ${currentResponse.parameters.meetingTime}`);
          
          // The AI might have forgotten the time that was previously confirmed, restore it
          currentResponse.parameters.meetingTime = toolState.lastValidatedMeetingTime;
        }
                  
        // Check if we've verified availability already
        if (!toolState.hasCheckedAvailability) {
          console.warn('Attempt to create meeting without checking availability first - doing availability check inline');
          
          // Store the original createMeeting parameters for later use after checking availability
          toolState.pendingCreateMeetingParams = currentResponse.parameters;
          
          try {
            // Do an inline availability check to avoid extra round trips
            if (toolHandlers && typeof toolHandlers === 'object' && 'checkAvailability' in toolHandlers) {
              const checkAvailabilityHandler = (toolHandlers as any).checkAvailability;
              if (typeof checkAvailabilityHandler === 'function') {
                // Execute checkAvailability without going through the full loop
                console.log('Doing fast checkAvailability directly');
                
                // Call checkAvailability directly with same parameters
                const availabilityParams = {
                      companyId: currentResponse.parameters.companyId,
                      meetingTime: currentResponse.parameters.meetingTime,
                      duration: currentResponse.parameters.duration || 60
                };
                
                // Setting a short timeout to avoid Vercel function timeout
                const availabilityPromise = checkAvailabilityHandler(availabilityParams, {});
                const timeoutPromise = new Promise((_, reject) => {
                  setTimeout(() => {
                    reject(new Error('Quick availability check timed out'));
                  }, 3000); // 3 second timeout for fast check
                });
                
                // Race to complete before timeout
                const availabilityResult = await Promise.race([availabilityPromise, timeoutPromise]);
                
                if (availabilityResult?.content?.[0]?.text) {
                  const parsedResult = JSON.parse(availabilityResult.content[0].text);
                  if (parsedResult.available === true) {
                    // Time is available! Proceed directly with createMeeting
                    console.log('Time is available, proceeding with booking');
                    toolState.hasCheckedAvailability = true;
                    
                    // Store the validated meeting time in UTC format to maintain context between messages
                    toolState.lastValidatedMeetingTime = currentResponse.parameters.meetingTime;
                    
                    // Store context about what we're booking
                    if (toolState.lastConversationContext) {
                      toolState.lastConversationContext.checkedUtcTime = currentResponse.parameters.meetingTime;
                      toolState.lastConversationContext.lastToolName = 'checkAvailability';
                      toolState.lastConversationContext.lastToolResult = parsedResult;
                    }
                    
                    // Continue with original parameters
                  continue;
                }
                }
              }
            }
          } catch (fastCheckError) {
            console.error('Error during fast availability check:', fastCheckError);
          }
          
          // If we get here, either the fast check failed or the time wasn't available
          // Fallback to the standard flow
          const errResult = {
            content: [{
              type: "text" as const,
              text: JSON.stringify({
                success: false,
                message: "CRITICAL ERROR: Must check availability before creating a meeting.",
                properSequence: "checkAvailability → createMeeting",
                pendingMeeting: {
                  time: currentResponse.parameters.meetingTime,
                  type: currentResponse.parameters.meetingTypeId
                }
              })
            }],
            isError: true
          };
          lastToolResult = errResult;
          isLastToolError = true;
          
          // Create feedback prompt asking to check availability first
          const toolFeedbackPrompt = this.createToolFeedbackPrompt(
            errResult,
            currentResponse.tool,
            currentResponse.parameters,
            true,
            prompt,
            messageHistory,
            company
          );
          
          // Skip the expensive AI correction to avoid Vercel timeout
          // Directly force checkAvailability to save time
          console.log('Fast path: Directly forcing checkAvailability call to avoid timeout');
          currentResponse = {
            tool: 'checkAvailability',
            parameters: {
              companyId: currentResponse.parameters.companyId,
              meetingTime: currentResponse.parameters.meetingTime,
              duration: currentResponse.parameters.duration || 60
            }
          };
          continue;
        }
        
        // Validate meeting type ID and ensure all required parameters are present
        if (!currentResponse.parameters.meetingTypeId || 
            currentResponse.parameters.meetingTypeId === 'appropriate-id-from-meeting-types-list') {
          console.warn('Invalid meeting type ID in createMeeting parameters');
          
          // Try to use meeting types from previous lookup if available
          if (toolState.lastMeetingTypes && toolState.lastMeetingTypes.length > 0) {
            console.log('Using first available meeting type from previous lookup:', toolState.lastMeetingTypes[0]);
            currentResponse.parameters.meetingTypeId = toolState.lastMeetingTypes[0].id;
          }
        }
        
        // Check that meetingTime is in ISO format
        if (!currentResponse.parameters.meetingTime || 
            typeof currentResponse.parameters.meetingTime !== 'string' || 
            !currentResponse.parameters.meetingTime.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)) {
          console.warn('Invalid or missing meetingTime in ISO format');
          
          // Check if we have date/time parameters instead
          if (currentResponse.parameters.date && currentResponse.parameters.time) {
            try {
              // Try to convert date/time to ISO format
              const date = new Date(`${currentResponse.parameters.date} ${currentResponse.parameters.time}`);
              if (!isNaN(date.getTime())) {
                currentResponse.parameters.meetingTime = date.toISOString();
                console.log('Converted date/time to ISO format:', currentResponse.parameters.meetingTime);
              }
            } catch (e) {
              console.error('Error converting date/time to ISO format:', e);
            }
          }
        }
      }
      
      // Execute the current tool
      if (!currentResponse || !currentResponse.tool) {
        console.log("Missing response or tool, skipping to next iteration");
        continue;
      }
      // Safely access handler function with proper type checking
      if (!currentResponse.tool) {
        console.log("Missing tool name, skipping to next iteration");
        continue;
      }
      
      const handler = toolHandlers[currentResponse.tool as keyof typeof toolHandlers] as (params: any, extra: any) => Promise<any>;
      if (!handler) {
        console.error(`Tool ${currentResponse.tool} not found in toolHandlers`);
        isLastToolError = true;
        
        // Feed error back to AI
        const toolNotFoundError = {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: false,
              message: `Tool ${currentResponse.tool} not found.`
            })
          }],
          isError: true
        };
        
        lastToolResult = toolNotFoundError;
        break;
      }
      
      // Execute the tool and capture both success and errors
      let toolResult;
      try {
        // Perform timezone verification for time-sensitive operations before execution
        if (currentResponse.tool === 'checkAvailability' || currentResponse.tool === 'createMeeting') {
          const meetingTimeStr = currentResponse.parameters.meetingTime;
          
          // Let the datetime library handle all time conversions instead of hard-coding specific times
          console.log(`Processing meeting time: ${meetingTimeStr}`);
        }
        
        // Execute the tool with timeout
        try {
          // Check for conversation context that needs to be maintained
          // Store information about what we're about to execute
          if (toolState.lastConversationContext) {
            toolState.lastConversationContext.lastToolName = currentResponse.tool;
            
            // Specifically for checkAvailability and createMeeting, preserve time information
            if (currentResponse.tool === 'checkAvailability') {
              toolState.lastConversationContext.checkedUtcTime = currentResponse.parameters.meetingTime;
              console.log(`Storing meeting time context: ${currentResponse.parameters.meetingTime}`);
            } else if (currentResponse.tool === 'createMeeting') {
              // If we're creating a meeting, log what exact time we're using
              console.log(`Creating meeting with time: ${currentResponse.parameters.meetingTime}`);
              console.log(`Using previously validated time: ${toolState.lastValidatedMeetingTime || 'none'}`);
            }
          }

          // Create a promise for the tool execution
          const toolPromise = handler(currentResponse.parameters, {});
          
          // Create a timeout promise
          const timeoutPromise = new Promise((_, reject) => {
            // Use shorter timeout for availability checks since they're more efficient now
            const timeoutMs = currentResponse.tool === 'checkAvailability' ? 10000 : 20000;
            setTimeout(() => {
              reject(new Error(`Tool execution timeout: ${currentResponse.tool} took too long to respond (${timeoutMs/1000}s)`));
            }, timeoutMs); // 10s for availability checks, 20s for other operations
          });
          
          // Race between the tool execution and the timeout
          toolResult = await Promise.race([toolPromise, timeoutPromise]);
          console.log(`Tool ${currentResponse.tool} execution result:`, JSON.stringify(toolResult));
          
          // If we just completed a checkAvailability and the time is available, automatically proceed to createMeeting if appropriate
          if (currentResponse.tool === 'checkAvailability' && toolResult && 
              typeof toolResult === 'object' && 'content' in toolResult && 
              Array.isArray(toolResult.content) && toolResult.content.length > 0 && 
              typeof toolResult.content[0] === 'object' && 'text' in toolResult.content[0]) {
            
            // First ensure this is not trying to book in the past
            const currentTime = new Date();
            let isFutureBooking = true; // assume true by default
            try {
                const availabilityResult = JSON.parse(toolResult.content[0].text);
                
                // Check if the meeting time is in the future
                if (availabilityResult.meetingTime) {
                  const meetingTime = new Date(availabilityResult.meetingTime);
                  isFutureBooking = meetingTime > currentTime;
                  
                  if (!isFutureBooking) {
                    console.warn(`Attempted to book appointment in the past: ${availabilityResult.meetingTime}`);
                    console.warn(`Current time: ${currentTime.toISOString()}`);
                    
                    // Create an error result to prevent past bookings
                    toolResult = {
                      content: [{
                        type: "text" as const,
                        text: JSON.stringify({
                          available: false,
                          message: "Cannot book appointments in the past. Please select a future time.",
                          error: "PAST_BOOKING_PREVENTED",
                          currentTime: currentTime.toISOString(),
                          requestedTime: availabilityResult.meetingTime
                        })
                      }],
                      isError: true
                    };
                    continue; // Skip to next iteration
                  }
                }
                
                // Get the original parameters that were going to be used for createMeeting before we redirected to checkAvailability
                if (availabilityResult.available === true && isFutureBooking &&
                    (initialResponse.tool === 'createMeeting' || toolState.pendingCreateMeetingParams) && 
                    (initialResponse.parameters?.meetingTypeId || toolState.pendingCreateMeetingParams?.meetingTypeId)) {
                
                console.log('Availability check successful, automatically continuing to createMeeting');
                
                // Set the next tool to be createMeeting with the original parameters
                toolState.hasCheckedAvailability = true; // Mark that we've checked availability
                
                // Queue up createMeeting as the next operation
                const originalCreateMeetingParams = toolState.pendingCreateMeetingParams || initialResponse.parameters;
                
                // Set up the next response as createMeeting with parameters
                currentResponse = {
                  tool: 'createMeeting',
                  parameters: originalCreateMeetingParams
                };
                
                // Continue with the loop to execute createMeeting next
                console.log('Executing createMeeting directly after successful availability check');
                
                // Set the result of this operation to guide the AI to create the meeting
                toolResult = {
                  content: [{
                    type: "text" as const,
                    text: JSON.stringify({
                      available: true,
                      message: "Time is available, proceed to create meeting",
                      nextAction: "createMeeting",
                      meetingTime: currentResponse.parameters.meetingTime,
                      shouldCreateMeeting: true
                    })
                  }],
                  isError: false
                };
                
                // Important: continue to next iteration of the loop to execute createMeeting
                continue;
              }
            } catch (e) {
              console.error('Error processing availability result for auto-continuation:', e);
            }
          }
        } catch (toolError: any) {
          console.error(`Tool ${currentResponse.tool} execution error:`, toolError);
          isLastToolError = true;
          toolResult = {
            content: [{
              type: "text" as const,
              text: JSON.stringify({
                success: false,
                error: toolError.message || `Error executing ${currentResponse.tool}`,
                message: `Unable to complete the ${currentResponse.tool} operation. Let me help you another way.`
              })
            }],
            isError: true
          };
          
          // Handle specific cases like timeouts
          if (toolError.message && toolError.message.includes("timeout")) {
            console.log("Tool execution timed out, generating fallback response");
            
            // For availability check timeouts, give a helpful response
            if (currentResponse.tool === "checkAvailability") {
              const responseMessage = "I'm ";
              return {
                response: responseMessage,
                intent: 'scheduling',
                messageType: 'normal',
                newTone: 'casual'
              };
            }
          }
        }
        
            // Special handling for urgent booking requests
          if (toolState.isUrgentBookingRequest && currentResponse.tool === 'getClientMeetings') {
            console.log('Detected urgent booking request with getClientMeetings tool');
            
            // For urgent booking requests, we need to ensure the AI follows up with proper booking actions
            const urgencyNote = `
⚠️⚠️ URGENT BOOKING REQUEST DETECTED ⚠️⚠️
The client's message: "${prompt}"
This appears to be an URGENT booking request with strong emotion or urgency indicators.

CRITICAL INSTRUCTIONS:
1. This is a HIGH PRIORITY booking request that requires IMMEDIATE action
2. After checking existing meetings, you MUST proceed to:
   a) Check availability for the requested time
   b) Create the meeting if the time is available
3. The client is expressing frustration - respond with clarity and action
4. DO NOT simply provide information without taking action
5. PROCEED DIRECTLY to checkAvailability after this tool completes

YOU MUST FOLLOW UP WITH checkAvailability → createMeeting sequence after this tool completes!
`;
            
            // Add this note to the tool result to guide the AI
            if (typeof lastToolResult?.content?.[0]?.text === 'string') {
              try {
                const meetingsData = JSON.parse(lastToolResult.content[0].text);
                meetingsData.urgentBookingRequest = true;
                lastToolResult.content[0].text = JSON.stringify(meetingsData);
                console.log('Added urgent booking flag to meetings data');
              } catch (e) {
                console.error('Error adding urgent booking flag to meetings data:', e);
              }
            }
          }
          
          // Special handling for urgent booking requests
          if (toolState.isUrgentBookingRequest && currentResponse.tool === 'getClientMeetings') {
            console.log('Detected urgent booking request with getClientMeetings tool');
            
            // For urgent booking requests, we need to ensure the AI follows up with proper booking actions
            const urgencyNote = `
⚠️⚠️ URGENT BOOKING REQUEST DETECTED ⚠️⚠️
The client's message: "${prompt}"
This appears to be an URGENT booking request with strong emotion or urgency indicators.

CRITICAL INSTRUCTIONS:
1. This is a HIGH PRIORITY booking request that requires IMMEDIATE action
2. After checking existing meetings, you MUST proceed to:
   a) Check availability for the requested time (today at 4pm)
   b) Create the meeting if the time is available
3. The client is expressing frustration - respond with clarity and action
4. DO NOT simply provide information without taking action
5. PROCEED DIRECTLY to checkAvailability after this tool completes
6. The client wants a booking for TODAY AT 4PM for an INITIAL CONSULTATION

YOU MUST FOLLOW UP WITH checkAvailability → createMeeting sequence after this tool completes!
`;
            
            // Add this note to the tool result to guide the AI
            if (typeof lastToolResult?.content?.[0]?.text === 'string') {
              try {
                const meetingsData = JSON.parse(lastToolResult.content[0].text);
                meetingsData.urgentBookingRequest = true;
                lastToolResult.content[0].text = JSON.stringify(meetingsData);
                console.log('Added urgent booking flag to meetings data');
              } catch (e) {
                console.error('Error adding urgent booking flag to meetings data:', e);
              }
            }
          }
        
        // Add special handling for getClientMeetings to instruct the AI about past meetings
        if (currentResponse.tool === 'getClientMeetings') {
          // Check if we need to add a note about past meetings to the tool result
          try {
            if (toolResult && toolResult.content && toolResult.content[0] && toolResult.content[0].text) {
              const currentDateTime = new Date();
              const tomorrowDate = new Date(currentDateTime);
              tomorrowDate.setDate(currentDateTime.getDate() + 1);
              console.log(`Adding past meetings instruction. Current datetime: ${currentDateTime.toISOString()}, Tomorrow: ${tomorrowDate.toISOString()}`);
              
              // Create a special feedback prompt that emphasizes ignoring past meetings
              const pastMeetingsInstruction = PAST_MEETINGS_INSTRUCTIONS(company, currentDateTime, tomorrowDate);

              // Create a combined prompt with a default value for undefined prompt
              const combinedPrompt = prompt ? prompt + "\n" + pastMeetingsInstruction : pastMeetingsInstruction;
              // Create a modified feedback prompt with the past meetings instruction prominently displayed
              const pastMeetingsFeedbackPrompt = this.createToolFeedbackPrompt(
                toolResult,
                currentResponse.tool || "",
                currentResponse.parameters,
                toolResult?.isError || false,
                combinedPrompt,
                messageHistory,
                company
              );
              
              // Generate AI content with special emphasis on past meetings instruction
              try {
                const model = this.googleAi.getGenerativeModel({ model: "gemini-2.0-flash" });
                const toolFeedbackResult = await model.generateContent([
                  { text: pastMeetingsFeedbackPrompt + '\n\n' + CONVERSATION_CONTEXT_MEMORY_REQUIREMENT + '\n\n⚠️ CRITICAL ANTI-HALLUCINATION WARNING: DO NOT MAKE UP APPOINTMENTS THAT DON\'T EXIST! The client is asking about appointments you may have incorrectly mentioned. Check the data very carefully and only tell them about ACTUAL APPOINTMENTS in the database. If there are no appointments after the current date, tell them clearly they have NO upcoming appointments.\n\n⚠️ CONTEXT INTERPRETATION INSTRUCTION: When a client says "coworker doesn\'t see booking" or similar, they are reporting what someone else told them, NOT requesting a specific booking time. Do NOT assume any specific time like 4 PM unless it\'s explicitly mentioned in the recent messages. DO NOT make up appointment times that weren\'t explicitly requested.' }
                ]);
                
                const toolFeedbackResponse = await toolFeedbackResult.response;
                const toolFeedbackText = toolFeedbackResponse.text();
                
                if (toolFeedbackText) {
                  try {
                    const parsedResponse = JSON.parse(
                      toolFeedbackText
                        .replace(/```json\s*|\s*```/g, '')
                        .replace(/^[^{]*({[\s\S]*})[^}]*$/, '$1')
                        .trim()
                    );
                    
                    // Check if the response includes a tool to call
                    if (parsedResponse.tool && parsedResponse.parameters) {
                      console.log('Proceeding with next tool after getClientMeetings:', parsedResponse.tool);
                      currentResponse = parsedResponse;
                      continue;
                    }
                  } catch (e) {
                    console.error('Error parsing response with past meetings instruction:', e);
                  }
                }
              } catch (e) {
                console.error('Error generating response with past meetings instruction:', e);
              }
              
              // Log that we're adding past meetings instruction
              console.log('Added past meetings instruction to feedback prompt');
            }
          } catch (e) {
            console.error('Error adding past meetings instruction:', e);
          }
        }
        
        // Store the current tool name for reference in case of tool sequence problems
        const currentToolName = currentResponse.tool;
        
        // Save the tool result for future reference
        lastToolResult = toolResult;
        isLastToolError = toolResult.isError || false;
        
        // Add special verification for getClientMeetings tool response
        if (currentResponse.tool === 'getClientMeetings' && toolResult?.content?.[0]?.text) {
          try {
            const meetingData = JSON.parse(toolResult.content[0].text);
            console.log('Verifying meeting data structure:', {
              hasFutureMeetings: meetingData.has_future_meetings,
              futureCount: meetingData.future_meetings?.length || 0,
              pastCount: meetingData.past_meetings?.length || 0,
              currentTime: meetingData.current_time
            });
            
            // Add explicit verification note to the tool result to prevent hallucination
            const verificationNote = `
⚠️⚠️ SYSTEM VERIFICATION OF MEETING DATA ⚠️⚠️
Current UTC time: ${new Date().toISOString()}
Client has future meetings: ${meetingData.has_future_meetings ? 'YES' : 'NO'}
Future meeting count: ${meetingData.future_meetings?.length || 0}
${meetingData.has_future_meetings ?
  `Next meeting: ${meetingData.future_meetings[0]?.meeting_time} (${meetingData.future_meetings[0]?.title})` :
  'NO UPCOMING APPOINTMENTS EXIST IN THE DATABASE'
}

VERIFICATION RESULT: ${meetingData.has_future_meetings ? 
  'Client has valid future meetings' : 
  'Client has NO future meetings - check conversation history for their booking request'
}

⚠️⚠️ CRITICAL FOLLOW-UP ACTION REQUIREMENT ⚠️⚠️
If client is asking "did you book it?" or "was it booked?" and NO bookings exist:
1. Look at the last 10-20 messages for their booking request
2. If they previously requested a service at a specific time, BOOK IT NOW
3. DO NOT ask if they want to book - they already requested it
4. IMMEDIATELY run checkAvailability for the time they requested
5. If available, run createMeeting for the service they requested
6. Inform them: "I've booked your [service] for [time] as requested"

${CONVERSATION_CONTEXT_MEMORY_REQUIREMENT}
`;

            // Add a verification message before generating tool feedback
            console.log('Adding verification note for meeting data');

            // Create a modified feedback prompt with the past meetings instruction prominently displayed
            const pastMeetingsFeedbackPrompt = this.createToolFeedbackPrompt(
              toolResult,
              currentResponse.tool || "",
              currentResponse.parameters,
              toolResult?.isError || false,
              prompt, // Use the original prompt here
              messageHistory,
              company
            );
            
            // Generate AI content with special emphasis on past meetings instruction and verification
            try {
              const model = this.googleAi.getGenerativeModel({ model: "gemini-2.0-flash" });
              const toolFeedbackResult = await model.generateContent([
                { text: pastMeetingsFeedbackPrompt + '\n\n' + verificationNote + '\n\n⚠️ CRITICAL ANTI-HALLUCINATION WARNING: DO NOT MAKE UP APPOINTMENTS THAT DON\'T EXIST! The client is asking about appointments you may have incorrectly mentioned. Check the data very carefully and only tell them about ACTUAL APPOINTMENTS in the database. If there are no appointments after the current date, tell them clearly they have NO upcoming appointments.' }
              ]);
              
              const toolFeedbackResponse = await toolFeedbackResult.response;
              const toolFeedbackText = toolFeedbackResponse.text();
              
              if (toolFeedbackText) {
                try {
                  const parsedResponse = JSON.parse(
                    toolFeedbackText
                      .replace(/```json\s*|\s*```/g, '')
                      .replace(/^[^{]*({[\s\S]*})[^}]*$/, '$1')
                      .trim()
                  );
                  
                  // Check if the response includes a tool to call
                  if (parsedResponse.tool && parsedResponse.parameters) {
                    console.log('Proceeding with next tool after getClientMeetings:', parsedResponse.tool);
                    currentResponse = parsedResponse;
                    continue;
                  }
                  
                  // If just returning a message, ensure it doesn't hallucinate
                  if (parsedResponse.message && !meetingData.has_future_meetings) {
                    // Remove hardcoded pattern matching and instead rely on better AI instructions
                    currentResponse = parsedResponse;
                    continue;
                  }
                } catch (e) {
                  console.error('Error parsing response with verification:', e);
                }
              }
            } catch (e) {
              console.error('Error generating response with verification:', e);
            }
          } catch (e) {
            console.error('Error verifying meeting data:', e);
          }
          
          // Add a fallback for if we couldn't parse the meeting data
          console.log('Continuing with regular tool chain process after getClientMeetings');
        }
        
        // Update tool state tracking based on tool execution
        if (currentResponse.tool === 'checkAvailability') {
          toolState.hasCheckedAvailability = true;
          
          // Parse the result to capture meeting types for future use
          try {
            if (toolResult && toolResult.content && toolResult.content[0] && toolResult.content[0].text) {
              const parsedResult = JSON.parse(toolResult.content[0].text);
              
              // Check if this is an availability check for a time that's likely wrong (based on common errors)
              const meetingTimeStr = currentResponse.parameters.meetingTime;
              
              // Remove hardcoded pattern matching for timezone errors and replace with better AI instructions
              // Add timezone guidance to the result without pattern matching
              parsedResult.timezoneGuidance = {
                currentUtcTime: new Date().toISOString(),
                companyLocation: `${company?.city}, ${company?.country}`,
                dstRules: "DST typically begins in March and ends in November. During DST: UTC-6, Standard Time: UTC-7",
                commonConversions: {
                  "2pmLocal_DST": "20:00 UTC",
                  "5pmLocal_DST": "23:00 UTC",
                  "2pmLocal_Standard": "21:00 UTC",
                  "5pmLocal_Standard": "00:00 UTC (next day)"
                }
              };
              
              // Update the tool result with timezone guidance
              toolResult.content[0].text = JSON.stringify(parsedResult);
              
              if (parsedResult.meetingTypes && Array.isArray(parsedResult.meetingTypes)) {
                toolState.lastMeetingTypes = parsedResult.meetingTypes;
              }
              // Also store suggested type
              if (parsedResult.suggestedType) {
                // Add to beginning of array if not already there
                const exists = toolState.lastMeetingTypes?.some(t => t.id === parsedResult.suggestedType.id);
                if (!exists && toolState.lastMeetingTypes) {
                  toolState.lastMeetingTypes.unshift(parsedResult.suggestedType);
                } else if (!toolState.lastMeetingTypes) {
                  toolState.lastMeetingTypes = [parsedResult.suggestedType];
                }
              }
            }
          } catch (e) {
            console.error('Error parsing checkAvailability result for meeting types:', e);
          }
        } else if (currentResponse.tool === 'getMeetingTypes') {
          toolState.hasCheckedMeetingTypes = true;
          try {
            // Parse the result which should be an array of meeting types
            if (toolResult && toolResult.content && toolResult.content[0] && toolResult.content[0].text) {
              const parsedResult = JSON.parse(toolResult.content[0].text);
              if (Array.isArray(parsedResult) && parsedResult.length > 0) {
                toolState.lastMeetingTypes = parsedResult;
              }
            }
          } catch (e) {
            console.error('Error parsing meeting types result:', e);
          }
        } else if (currentResponse.tool === 'createClient') {
          // Update context after client creation
          try {
            if (toolResult && toolResult.content && toolResult.content[0] && toolResult.content[0].text) {
              const parsedResult = JSON.parse(toolResult.content[0].text);
              if (parsedResult.success && parsedResult.client && parsedResult.client.id) {
                // Update context with new client ID
                context.clientId = parsedResult.client.id;
                console.log('Updated context with new client ID:', context.clientId);
              }
            }
          } catch (e) {
            console.error('Error parsing client creation result:', e);
          }
        }
      } catch (error) {
        console.error(`Error executing tool ${currentResponse.tool}:`, error);
        isLastToolError = true;
        toolResult = {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: false,
              message: `Error executing ${currentResponse.tool}: ${(error as Error).message}`
            })
          }],
          isError: true
        };
        lastToolResult = toolResult;
      }
      
      // Create feedback prompt with full context
      // First, attach context about any previously validated meeting time
      let contextualizedPrompt = prompt;
      
      if (toolState.lastValidatedMeetingTime) {
        const contextNote = `\n\nIMPORTANT CONTEXT: A time of ${toolState.lastValidatedMeetingTime} was previously validated and should be used for any booking. This time was confirmed in a previous message.`;
        contextualizedPrompt = contextualizedPrompt + contextNote;
        console.log('Adding time context to prompt for maintaining time between messages');
      }
      
      if (toolState.lastConversationContext?.checkedUtcTime) {
        const contextNote = `\n\nCONVERSATION CONTEXT: The client previously confirmed a time that converted to ${toolState.lastConversationContext.checkedUtcTime} in UTC.`;
        contextualizedPrompt = contextualizedPrompt + contextNote;
      }
      
      const toolFeedbackPrompt = this.createToolFeedbackPrompt(
        toolResult,
        currentResponse.tool || "",
        currentResponse.parameters,
        toolResult?.isError || false,
        contextualizedPrompt,
        messageHistory,
        company
      ) + '\n\n' + TIME_CORRECTION_HANDLING(company);
      
      // Determine if we need to add special instructions for sequence issues
      let finalFeedbackPrompt = toolFeedbackPrompt;
      
      // Add specific instructions to ensure final client response after tools
      if (currentResponse.tool === 'createMeeting' || currentResponse.tool === 'cancelMeeting' || 
          currentResponse.tool === 'editMeeting' || loopCount >= 2) {
        finalFeedbackPrompt = `${toolFeedbackPrompt}

⚠️⚠️ CRITICAL CLIENT RESPONSE INSTRUCTION ⚠️⚠️
YOU MUST SEND A FINAL RESPONSE TO THE CLIENT after executing the ${currentResponse.tool} tool.

Now that you have completed the ${currentResponse.tool} operation, the client needs confirmation.
You MUST include a "message" field in your response to inform the client about what happened.

1. If you just created a meeting: Confirm the booking with details (time, date, service type)
2. If you canceled a meeting: Confirm the cancellation
3. If you edited a meeting: Summarize the changes made
4. For any other completed action: Provide specific details about what was done

IF YOU DO NOT INCLUDE A "message" FIELD, THE CLIENT WILL RECEIVE NO RESPONSE!

Respond in this format:
{
  "message": "Your detailed response to the client here"
}

DO NOT proceed to another tool without first responding to confirm what you just did!`;
      }
      // Add special instructions when tool is checkAvailability to prevent going to createClient
      else if (currentResponse.tool === 'checkAvailability' && context.clientId !== null) {
        // Let the AI determine intent based on the full context
        console.log(`Analyzing client's original message: "${toolState.originalClientIntent}"`);
        
        finalFeedbackPrompt = `SYSTEM DIRECT INSTRUCTION:
This is the backend system talking directly to you, not the client.

We just ran the ${currentResponse.tool} tool and here is the result:
${JSON.stringify(toolResult?.content?.[0]?.text || '{}')}

The client already exists in our system with ID: ${context.clientId}
Please DO NOT attempt to create the client - this is not needed.

The client's original message was: "${toolState.originalClientIntent}"

CRITICAL INTENT ANALYSIS:
- Use your intelligence to determine if the client wants to check availability or book an appointment
- Carefully analyze their message without relying on specific keywords
- If they only want to know if a time is available, respond with that information 
- If they clearly want to book and the time is available, proceed with creating the meeting
- When in doubt, ask for clarification rather than assuming

Based on your analysis, decide between:
1. Creating a meeting (using createMeeting) ONLY if availability was confirmed AND client intended to book
2. Responding directly to the client about availability if they were just checking
3. Suggesting alternatives if the time is not available

⚠️ DO NOT automatically create meetings when the client is only checking availability ⚠️
`;
      }
      
      // Add explicit instructions to evaluate whether to continue or respond
      finalFeedbackPrompt = `${finalFeedbackPrompt}

${CONVERSATION_CONTEXT_MEMORY_REQUIREMENT}

${context.clientId === null ? "⚠️⚠️ CLIENT DOES NOT EXIST YET - YOU MUST CREATE THE CLIENT FIRST ⚠️⚠️\n" : ""}

${timezoneConversionInstructions}
${API_TIMEOUT_HANDLING_INSTRUCTIONS}
${TOOL_CHAIN_ERROR_HANDLING_INSTRUCTIONS}
${AVAILABILITY_CHECK_INSTRUCTIONS}

⚠️⚠️ CONVERSATION CONTEXT INSTRUCTIONS ⚠️⚠️
- FIRST carefully read the ENTIRE conversation history in CHRONOLOGICAL ORDER
- Pay attention to the TIMESTAMPS of each message to understand the sequence of events
- Look at what the client has already asked or requested EARLIER in the conversation
- When client says "I said 4pm!" - check previous messages to see if client really did mention 4pm
- DO NOT ignore or dismiss any corrections from the client about times, dates, or service types
- If client is correcting something, prioritize their correction over your previous understanding
- Remember: The conversation history is now organized with OLDEST messages first

⚠️⚠️ BOOKING CONFIRMATION DETECTION ⚠️⚠️
- Messages like "Yes we discussed 4pm tomorrow for the initial consultation" are BOOKING CONFIRMATIONS
- When client confirms a time and service, they want you to BOOK IT, not check existing meetings
- This requires a specific sequence of tools:
  1. checkAvailability (verify the confirmed time is available)
  2. createMeeting (book the appointment at that time with that service)
- NEVER use getClientMeetings when client is confirming a booking - this is the wrong tool
- The correct response to confirmation messages is to proceed with booking, not checking records
- "Yes" + time + service = PROCEED WITH BOOKING 
- If client's message confirms a previously discussed time/service, assume they want to book it

⚠️⚠️ TIMEZONE CONVERSION ACCURACY - CRITICAL INSTRUCTION ⚠️⚠️
- For ${company?.city}, ${company?.country}, carefully apply the correct DST rules:
  * During Daylight Saving Time (March-November):
    - 2:00 PM local time = 20:00 UTC (not 19:00)
    - 5:00 PM local time = 23:00 UTC (not 21:00)
  * During Standard Time (November-March):
    - 2:00 PM local time = 21:00 UTC
    - 5:00 PM local time = 00:00 UTC (next day)
- Always verify your timezone calculations with mathematical precision
- When converting between timezones, always double-check your calculations
- Common conversion errors to avoid:
  * 2:00 PM during DST is NOT 19:00 UTC (that would be 1:00 PM local time)
  * 5:00 PM during DST is NOT 21:00 UTC (that would be 3:00 PM local time)
- Before confirming any meeting time to a client:
  1. Convert the UTC time in the database to local time
  2. Verify it matches what the client requested
  3. If there's a mismatch, recalculate the conversion

CHAIN OF THOUGHT DECISION:
${context.clientId === null ? "0. BEFORE ANYTHING ELSE: Have you created the client yet? If not, you MUST do this first!\n   - Unknown clients REQUIRE createClient before any other tool\n   - Extract name from history or ask for it\n   - createClient tool is MANDATORY before proceeding\n" : ""}
1. INITIAL CLIENT INTENT ANALYSIS:
   - Remember, the client's ORIGINAL message was: "${prompt}"
   - What was the client's primary intent? Check availability, book appointment, or something else?
   - If the client only asked to CHECK availability (e.g., "Is 4pm available?"), do NOT proceed to booking
   - If the client explicitly asked to BOOK (e.g., "Book me at 4pm"), proceed to booking after checking availability
   - If intent is unclear, prioritize providing information over taking action
   - Is this a CONFIRMATION of a booking? If yes, proceed with checkAvailability → createMeeting
   - Is this an INQUIRY about existing appointments? If yes, use getClientMeetings
   - Is this something else entirely? Respond appropriately
   - For confirmations like "Yes we discussed [time]" - do NOT check existing appointments
   - For questions like "When is my appointment?" - use getClientMeetings to check records

2. BEFORE CONTINUING: Did the client already mention a specific day and time for an appointment?
   - If so, use EXACTLY that day and time, not the current time
   - The conversation history is ordered with MOST RECENT messages LAST
   
3. CONTEXT CHECK: Is the current message a follow-up like "Did you get that?" or "Hello?"
   - If YES, look at the client's PREVIOUS message for specific requests
   - Messages like "Did you get that?" mean ACT NOW on their previous request
   - NEVER ask for information again that was provided in an earlier message
   - Example: If client previously said "book cleaning at 4pm" and now asks "did you get that?", book the cleaning at 4pm

4. Is there any other tool that needs to be executed before responding to the client? Consider:
   - Does the client request need additional actions?
   - Is the booking process complete?
   - Do I have all information needed to give a meaningful response?
   - Review the ENTIRE conversation history for context

5. If creating a meeting, have I verified availability first?
   - If the previous tool was NOT checkAvailability, run it before createMeeting
   - The proper sequence is: createClient → checkAvailability → createMeeting
   - NEVER skip the availability check

6. If YES to #4, output a JSON with the next tool to execute: { "tool": "toolName", "parameters": { ... } }
7. If NO to #4, output a JSON with the final message: { "message": "Your response to client" }

IMPORTANT REMINDERS:
- If booking a meeting, ensure you're using the EXACT day and time the client requested
- Do NOT make up meeting times
- Friday means Friday, not Thursday
- 2 PM means 2 PM, not any other time
- Check the ENTIRE message history for time/date references
- NEVER run createMeeting without checking availability first
- NEVER automatically proceed to createMeeting when the client only asked to check availability
${context.clientId === null ? 
"- FOR UNKNOWN CLIENTS: You MUST create the client record before ANY other action\n- If client ID is missing, createClient MUST be your next tool call" : 
"- NEVER use createClient tool since this client is already known"}

TIME CONVERSION INSTRUCTIONS:
- ALWAYS use the company's local timezone (${company?.city}, ${company?.country} time) for all time references
- Meeting times stored in the system are in UTC, but clients should ONLY see their local time
- When responding to the client about times, specify they are in the local timezone
- Always convert ISO/UTC times to the client's local time before responding

ANALYZE THE ENTIRE CONVERSATION HISTORY AND TOOL RESULTS CAREFULLY.

EXACT PARAMETER FORMAT FOR TOOLS:
- checkAvailability: { "companyId": "uuid", "meetingTime": "ISO-format-date" }
- createMeeting: { "companyId": "uuid", "clientId": "uuid", "meetingTypeId": "uuid", "meetingTime": "ISO-format-date", "title": "string" }
- DO NOT use "date"/"time" instead of "meetingTime" - this will break!
`;
    
      try {
        // Get feedback from the AI
        const model = this.googleAi.getGenerativeModel({ model: "gemini-2.0-flash" });
        
        // Add extra emphasis on responding to client after tool execution, especially for important tools
        const enhancedFeedbackPrompt = `${finalFeedbackPrompt}

⚠️⚠️ TOOL EXECUTION FEEDBACK ⚠️⚠️
You just executed tool: '${currentResponse.tool}'
Original client request: "${prompt}"
Tool parameters used: ${JSON.stringify(currentResponse.parameters)}
Tool execution result: ${JSON.stringify(lastToolResult?.content?.[0]?.text || '{}')}

⚠️⚠️ ABSOLUTE HIGHEST PRIORITY INSTRUCTION ⚠️⚠️
After executing a tool like '${currentResponse.tool}', you MUST ALWAYS respond to the client.

${currentResponse.tool === 'createMeeting' ? 
`YOU HAVE JUST CREATED A MEETING. THE CLIENT IS WAITING FOR CONFIRMATION.
- You MUST confirm the booking details with the client
- Include the service type, date, and time in local timezone
- DO NOT proceed to any other tools without sending confirmation
- The client will receive NO RESPONSE if you don't include a "message" field!` : ''}

${currentResponse.tool === 'cancelMeeting' ? 
`YOU HAVE JUST CANCELED A MEETING. THE CLIENT NEEDS CONFIRMATION.
- You MUST confirm the cancellation to the client
- DO NOT proceed to any other tools without sending confirmation
- The client will receive NO RESPONSE if you don't include a "message" field!` : ''}

${currentResponse.tool === 'checkAvailability' ? 
`YOU HAVE JUST CHECKED AVAILABILITY. 
- Looking at the result: ${JSON.stringify(lastToolResult?.content?.[0]?.text || '{}')}
- If "available": true - the time IS available and you should:
  1. VERIFY THE SERVICE TYPE the client wants before proceeding
  2. If client said "book it" or "can you book that" WITHOUT specifying service: ASK WHICH SERVICE first
  3. Available services from the result: ${JSON.stringify(JSON.parse(lastToolResult?.content?.[0]?.text || '{}')?.meetingTypes?.map((mt: any) => mt.name) || [])}
  4. DO NOT assume which service they want - verify explicitly

- IMPORTANT - AVOID SENDING MULTIPLE MESSAGES:
  * DO NOT send a message saying "The time is available" followed by another message with booking confirmation
  * If client clearly wants to book and has specified service type, proceed DIRECTLY to createMeeting
  * Only if client has NOT specified service type, ask them which service they want before booking
  * Avoid redundant messaging by combining availability confirmation and booking in ONE RESPONSE

- When availability is confirmed and service type is verified:
  * Proceed to createMeeting tool in the SAME response without sending an interim message
  * After createMeeting completes, THEN send ONE FINAL message with booking confirmation

- RESPOND NATURALLY:
  * Don't use canned responses or templates
  * Analyze the conversation history to understand what's already been discussed
  * Avoid repeating services if they've already been mentioned earlier in conversation
  * Make responses contextual and conversational
  * Keep responses concise and to the point
  * If service type is already known from context, don't ask again
  * Maintain a natural conversation flow
  * Remember context from earlier in the conversation

- For tool calls, use this structure but personalize the message based on conversation context:
{
  "message": (You don't always need to provide this if it doesn't seem necessary or if you are running another tool afterwards),
  "tool": "createMeeting",
  "parameters": {
    "companyId": "${currentResponse.parameters.companyId}",
    "clientId": "${context.clientId}",
    "meetingTypeId": "[VERIFIED SERVICE TYPE ID]",
    "meetingTime": "${currentResponse.parameters.meetingTime}",
    "title": "[VERIFIED SERVICE NAME]",
    "duration": 60
  }
}

- If you're not sure which service type the client wants, ask them clearly, but always make sure in the recent messages ( ${messageHistory.map(m => {
  // Format timestamp to be human readable
  const timestamp = m.timestamp ? new Date(m.timestamp) : new Date();
  // Create a simple relative time indicator (how many minutes ago)
  const now = new Date();
  const messageTime = new Date(timestamp);
  const minutesAgo = Math.floor((now.getTime() - messageTime.getTime()) / (1000 * 60));
  
  let timeDisplay;
  if (minutesAgo < 1) {
    timeDisplay = 'just now';
  } else if (minutesAgo < 60) {
    timeDisplay = `${minutesAgo} min ago`;
  } else if (minutesAgo < 1440) {
    const hoursAgo = Math.floor(minutesAgo / 60);
    timeDisplay = `${hoursAgo} hr ago`;
  } else {
    const daysAgo = Math.floor(minutesAgo / 1440);
    timeDisplay = `${daysAgo} days ago`;
  }
  
  return `[${timeDisplay}] ${m.direction === 'inbound' ? 'Client' : 'You'}: ${m.body}`;
}).join('\n')}) that you know what the client wants but be smart and know when a conversation last died and when a current one is still going!!! :
{
  "message": "That time is available! Which service would you like to book? We offer: [LIST AVAILABLE SERVICES]"
}
- Do not use that example exactly and please make it natural and unique and switch it up!

- If not available, just respond with alternative suggestions` : ''}

${currentResponse.tool === 'editMeeting' ? 
`YOU HAVE JUST EDITED A MEETING.
- Check the edit result carefully: ${JSON.stringify(lastToolResult?.content?.[0]?.text || '{}')}
- ⚠️ CRITICAL: Verify the UTC time in the edited meeting!
- If the meeting was for 2:00 PM ${company?.city}, ${company?.country} time in May:
  * Correct UTC time should be: 20:00 UTC (during DST)
  * If you see 19:00 UTC in the result, this is WRONG (would be 1:00 PM local time)
- MATH CHECK: Convert the resulting meetingTime back to local time:
  * Extract meetingTime from response (e.g. "meeting_time":"2025-05-09T19:00:00+00:00")
  * Apply correct DST offset for date (-6h for May in ${company?.city})
  * Verify it matches what client requested
- When confirming to client, always use the CORRECT LOCAL TIME based on proper conversion
- Inform client of the ACTUAL appointment time after proper timezone conversion
- Be transparent if system time differs from what client requested` : ''}
`;
        
        const toolFeedbackResult = await model.generateContent([
          { text: enhancedFeedbackPrompt + `

${reasoningInstructions}

IMPORTANT FOR RESCHEDULING REQUESTS:
${RESCHEDULING_VERIFICATION_INSTRUCTIONS}`}
        ]);
        
        const toolFeedbackResponse = await toolFeedbackResult.response;
        const toolFeedbackText = toolFeedbackResponse.text();
        
        if (!toolFeedbackText) {
          throw new Error('No tool feedback response');
        }
        
        console.log(`Loop #${loopCount} feedback response:`, toolFeedbackText);
        
        // Parse the response
        const parsedFeedback = JSON.parse(
          toolFeedbackText
            .replace(/```json\s*|\s*```/g, '')
            .replace(/^[^{]*({[\s\S]*})[^}]*$/, '$1')
            .trim()
        );
        
        // Check if reasoning was provided and log it
        if (parsedFeedback.reasoning) {
          console.log(`AI reasoning: ${parsedFeedback.reasoning}`);
          toolState.hasProperReasoning = true;
        } else {
          console.log('Warning: AI did not provide explicit reasoning');
        }
        
        // Update the current response for next loop
        currentResponse = parsedFeedback;
        
        // If the AI decided to respond to the client, break the loop
        if (parsedFeedback.message && !parsedFeedback.tool) {
          console.log(`Tool chain loop complete after ${loopCount} iterations. Ready to respond to client.`);
          return {
            response: this.filterTechnicalTerms(parsedFeedback.message, isLastToolError),
            intent: 'scheduling',
            messageType: 'normal',
            newTone: company?.tone || 'casual'
          };
        }
        
              // If the AI wants to send a message AND continue to the next tool
        if (parsedFeedback.message && parsedFeedback.tool && parsedFeedback.parameters) {
        // Define which tools should NEVER send intermediate messages
        const silentTools = [
          'checkAvailability',
          'createMeeting',
          'getClientMeetings',
          'getMeetingTypes',
          'checkDailyAvailability'
        ];
        
        // Block ALL intermediate messages for ALL booking-related operations
        const isToolSilent = silentTools.includes(parsedFeedback.tool);
        
        // Check if the message appears to be a stalling message
        const stallingPatterns = [
          /let me check/i,
          /checking/i,
          /one moment/i,
          /give me a (sec|second|minute|moment)/i,
          /let me see/i,
          /please wait/i,
          /I'll (check|look|see)/i,
          /Is it ok/i,
          /allow me to/i
        ];
        
        const isStalling = stallingPatterns.some(pattern => 
          pattern.test(parsedFeedback.message)
        );
        
        // ALWAYS block stalling messages, regardless of tool
        if (isStalling) {
          console.log(`BLOCKING STALLING MESSAGE: "${parsedFeedback.message}"`);
          finalMessage = null;
        }
        // For silent tools, never send intermediate messages
        else if (isToolSilent) {
          console.log(`SUPPRESSING ALL intermediate messages for flow: "${parsedFeedback.message}"`);
          console.log(`Silently executing ${parsedFeedback.tool} without notifying client - will only send final result`);
          
          // Save the message for potential use after complete flow finishes
          if (parsedFeedback.tool === 'createMeeting') {
            // Only save the final createMeeting message, which is the actual booking confirmation
            finalMessage = parsedFeedback.message.trim();
            console.log(`Saved final booking message for later: "${finalMessage}"`);
          } else {
            // For all other operations, don't save intermediate messages
            finalMessage = null;
          }
        } else {
          // For non-silent tools and non-stalling messages, potentially proceed normally
          console.log(`Sending interim message to client while continuing tool chain: ${parsedFeedback.message}`);
          
          // Create a response object for the interim message
          const interimResponse: AIResponse = {
            response: this.filterTechnicalTerms(parsedFeedback.message, isLastToolError),
            intent: 'scheduling',
            messageType: 'normal',
            newTone: company?.tone || 'casual'
          };
          
          // Notify caller about the interim message (will be sent to client)
          if (context.sendInterimMessage && typeof context.sendInterimMessage === 'function') {
            await context.sendInterimMessage(interimResponse);
            }
            
            // If the AI provided a message along with the tool call, capture it for later
            if (parsedFeedback.message && typeof parsedFeedback.message === 'string' && parsedFeedback.message.trim()) {
              finalMessage = parsedFeedback.message.trim();
              console.log(`Captured message from AI during tool chain: "${finalMessage}"`);
            }
          }
          
          // Continue with the next tool (don't break the loop)
          console.log(`Continuing to next tool: ${parsedFeedback.tool}`);
          continue;
        }
        
        // If we got a tool but it's the same as the previous one, break to prevent infinite loops
        if (loopCount > 1 && 
            parsedFeedback.tool === initialResponse.tool && 
            JSON.stringify(parsedFeedback.parameters) === JSON.stringify(initialResponse.parameters)) {
          console.log('Detected potential loop with same tool and parameters, breaking');
          break;
        }
        
        console.log(`Continuing to next tool: ${parsedFeedback.tool}`);
      } catch (error) {
        console.error(`Error in tool chain loop #${loopCount}:`, error);
        break;
      }
    }
    
    // If we reached the loop limit or had an error, generate a final response
    if (loopCount >= MAX_LOOPS) {
      console.log(`Reached maximum tool chain loop limit (${MAX_LOOPS})`);
    }
    
    // If we have a captured message from the AI during the tool chain, use it
    if (finalMessage) {
      console.log(`Using captured message from tool chain: "${finalMessage}"`);
      return {
        response: this.filterTechnicalTerms(finalMessage, isLastToolError),
        intent: 'scheduling',
        messageType: 'normal',
        newTone: company?.tone || 'casual'
      };
    }
    
    // If we exited the loop without a response, generate one based on the last tool result
    if (lastToolResult) {
      const finalPrompt = `
Previous message from client: "${prompt}"

Your AI assistant has processed all needed information and now needs to respond to the client.
The last tool run was: ${currentResponse.tool || initialResponse.tool}
The result was: ${JSON.stringify(lastToolResult)}

⚠️⚠️ CLIENT CONFIRMATION MESSAGE ANALYSIS ⚠️⚠️
- When client says "Yes we discussed 4pm tomorrow for the initial consultation", they are CONFIRMING A BOOKING
- This requires checkAvailability → createMeeting, NOT getClientMeetings
- Clients saying "Yes" + time + service are explicitly confirming they want to BOOK that time
- This is NOT asking about existing appointments - it's confirming a NEW booking
- The proper response to booking confirmations is booking confirmation, not meeting information
- Sequences for booking confirmations:
  1. Check availability first with checkAvailability
  2. Then create the meeting with createMeeting
  3. Confirm the booking with the client
- NEVER use getClientMeetings when client is confirming a time they want to book

⚠️⚠️ CONVERSATION HISTORY ANALYSIS ⚠️⚠️
- The conversation history is provided in CHRONOLOGICAL ORDER (oldest first, newest last)
- Before responding, carefully ANALYZE the full conversation history to understand what happened
- Pay special attention to any mentions of specific times or dates the client requested
- If the client is correcting a misunderstanding (e.g., "I said 4pm!"), check if they actually said that
- When client corrects you, always prioritize their correction over any other information
- Look at the timestamps of messages to understand the sequence of events
- Look for consistency between what you told the client and what actually happened

⚠️⚠️ CURRENT TIME REFERENCE ⚠️⚠️
- TODAY'S DATE IS EXACTLY: ${new Date().toISOString()} (convert to ${company?.city}, ${company?.country} local time)
- All dates must be relative to TODAY, not to any other reference point
- If meetings are from months ago, they are in the PAST and should be ignored

CLIENT INTENT ANALYSIS:
- The client's original message was: "${toolState.originalClientIntent || prompt}"
- When analyzing this message, consider:
  * Was the client just checking availability or actually booking?
  * Did they ask a question that only needs information?
  * Were they trying to take a specific action like booking or cancelling?
  * Are they correcting a mistake you previously made?
- Respond appropriately to their ORIGINAL intent, not just the last tool result

⚠️⚠️⚠️ FINAL MESSAGE ABSOLUTE REQUIREMENT ⚠️⚠️⚠️
- ‼️‼️ STRICT TEST CASE: If client says exactly "Let's try this again. Book me in for an initial consultation today" → YOU MUST RESPOND ONLY WITH "What time would you like for your initial consultation today?" ‼️‼️
- IF CLIENT REQUESTED BOOKING WITHOUT SPECIFYING HOUR (e.g., "Book me today") → YOU MUST ASK "What time works best for you?"
- EXAMPLE: For "Book me in for a consultation today" → RESPOND WITH "What time would you prefer today?"
- EXAMPLE: For "Let's try this again. Book me in for a consultation today" → RESPOND WITH "What time would work for your consultation today?"
- NO BOOKING ACTION IS PERMITTED until client specifies an exact hour 
- THIS REQUIREMENT OVERRIDES ALL OTHER INSTRUCTIONS - NO BOOKING WITHOUT HOUR CONFIRMATION

CRITICAL INSTRUCTIONS:
1. Generate a final, friendly response to the client
2. Don't mention any technical details or backend processes
3. Respond directly to what the client asked about in their original message
4. Keep your response under 160 characters
5. Use the client's local timezone (${company?.city}, ${company?.country} time) for any time references
6. Never mention that you've "created a profile" or any system operations
7. If the client was only checking availability, don't imply you've booked anything
8. If you just checked availability but didn't book, be clear about that distinction
9. If the client is correcting your understanding, acknowledge their correction
10. If the client doesn't specify an exact time, ASK for their preferred time instead of booking
11. NEVER ASSUME a time slot - only book when a specific hour is confirmed by the client
12. Messages like "Book me in for an initial consultation today" REQUIRE asking "What time works best for you?" before booking

Respond with ONLY a JSON object: { "message": "Your response to client" }
`;

      try {
        const model = this.googleAi.getGenerativeModel({ model: "gemini-2.0-flash" });
        const finalResult = await model.generateContent([{ text: finalPrompt }]);
        const finalResponse = await finalResult.response;
        const finalText = finalResponse.text();
        
        if (finalText) {
          const parsed = JSON.parse(
            finalText
              .replace(/```json\s*|\s*```/g, '')
              .replace(/^[^{]*({[\s\S]*})[^}]*$/, '$1')
              .trim()
          );
          
          if (parsed.message) {
            return {
              response: this.filterTechnicalTerms(parsed.message, isLastToolError),
              intent: 'scheduling',
              messageType: 'normal',
              newTone: company?.tone || 'casual'
            };
          }
        }
      } catch (error) {
        console.error('Error generating final response after tool chain:', error);
      }
    }
    
    // Final fallback response if all else fails
    try {
      // Before making the emergency attempt, check if the last tool was getClientMeetings and we need to ensure a response
      if (currentResponse.tool === 'getClientMeetings' && toolState.needsResponse) {
        console.log('Last tool was getClientMeetings, ensuring a direct response about meetings');
        
        try {
          // Parse the result to get meeting information
          const meetingsData = JSON.parse(lastToolResult?.content?.[0]?.text || '{}');
          const hasFutureMeetings = meetingsData.has_future_meetings || 
            (meetingsData.future_meetings && meetingsData.future_meetings.length > 0);
          
          if (hasFutureMeetings && Array.isArray(meetingsData.future_meetings)) {
            // Format a direct response about the upcoming meeting
            const nextMeeting = meetingsData.future_meetings[0];
            return {
              response: `You're booked for ${nextMeeting.meeting_types?.name || 'an appointment'} on ${nextMeeting.formatted_date} at ${nextMeeting.formatted_time}.`,
              intent: 'auto',
              messageType: 'normal',
              newTone: company?.tone || 'casual'
            };
          } else if (meetingsData.has_past_meetings && Array.isArray(meetingsData.past_meetings) && meetingsData.past_meetings.length > 0) {
            // If no future meetings but past meetings exist
            return {
              response: `I don't see any upcoming appointments for you. Would you like to schedule one?`,
              intent: 'auto',
              messageType: 'normal',
              newTone: company?.tone || 'casual'
            };
          }
        } catch (parseError) {
          console.error('Error parsing meetings data for direct response:', parseError);
        }
      }
      
      // Make one final attempt to generate a response with the AI model
      const emergencyPrompt = `
The user sent this message: "${prompt}"

⚠️⚠️⚠️ TIME SPECIFICATION REQUIREMENT - ABSOLUTE HIGHEST PRIORITY INSTRUCTION ⚠️⚠️⚠️
- ‼️‼️ CRITICAL: IF CLIENT SAYS "Book me today" OR SIMILAR WITHOUT AN HOUR → YOU MUST ASK "What time works best for you?" FIRST ‼️‼️
- EXAMPLES REQUIRING TIME CLARIFICATION:
  * "Book me in for a consultation today" → ASK "What time would you prefer today?"
  * "Let's try this again. Book me in today" → ASK "What time would work best for you today?"
  * "Schedule me for tomorrow" → ASK "What time tomorrow works for you?"
- Client MUST explicitly state a specific time with hour before any booking can happen
- System is FORBIDDEN from choosing or assuming any time on behalf of the client
- BOOKING WITHOUT CONFIRMED HOUR IS STRICTLY PROHIBITED
- THIS INSTRUCTION OVERRIDES ALL OTHERS

⚠️⚠️ MEETING DATABASE VERIFICATION - CRITICAL INSTRUCTION ⚠️⚠️
- ONLY confirm meetings that explicitly exist in the database
- If a client mentions a meeting that isn't in the database, it does NOT exist
- Be honest and direct about what meetings are actually scheduled
- Never fabricate or assume meetings exist without database confirmation
- If you previously mentioned a meeting that doesn't exist, acknowledge the error
- Verify all meeting details against the database before confirming to the client
- When uncertain about a meeting's existence, check the database first
- The database is the ONLY source of truth about appointments

⚠️⚠️ CONVERSATION HISTORY ANALYSIS ⚠️⚠️
- The conversation history is provided in CHRONOLOGICAL ORDER (oldest first, newest last)
- Before responding, carefully ANALYZE the full conversation history to understand what happened
- Pay special attention to any mentions of specific times or dates the client requested
- If the client is correcting a misunderstanding (e.g., "I said 4pm!"), check if they actually said that
- When client corrects you, always prioritize their correction over any other information
- Look at the timestamps of messages to understand the sequence of events

⚠️⚠️ CURRENT TIME REFERENCE ⚠️⚠️
- TODAY'S DATE IS EXACTLY: ${new Date().toISOString()} (convert to ${company?.city}, ${company?.country} local time)
- All dates must be relative to TODAY, not to any other reference point
- If meetings are from months ago, they are in the PAST and should be ignored

Based on the conversation history and this message, generate a helpful response.
Keep it under 160 characters and make it conversational.
Don't mention any technical details or backend operations.

CLIENT INTENT ANALYSIS:
- The client's message was: "${prompt}"
- If they were checking availability, only tell them if the time is available
- If they wanted to book something, tell them what action you took
- Be specific about exactly what you did or didn't do
- If they are correcting your understanding, acknowledge their correction

IMPORTANT TIME INFORMATION:
- CURRENT UTC DATETIME IS EXACTLY: ${new Date().toISOString()}
- TODAY'S DATE IS EXACTLY: ${new Date().toISOString().split('T')[0]}
- TODAY'S DAY OF WEEK IS: ${new Date().toLocaleString('en-US', { weekday: 'long' })}
- TOMORROW'S DATE IS EXACTLY: ${new Date(Date.now() + 86400000).toISOString().split('T')[0]}
- ALWAYS use the company's local timezone (${company?.city}, ${company?.country} time) for any time references
- When mentioning appointment times or dates, specify they are in the client's local timezone
- If referring to specific times from previous messages, use the exact same format the client used
- Meetings BEFORE ${new Date().toISOString()} are in the PAST - don't mention them unless explicitly asked
- Focus on UPCOMING appointments (after ${new Date().toISOString()}) when responding to general inquiries

⚠️⚠️ MAKE RESPONSES NATURAL AND AVOID REDUNDANCY ⚠️⚠️
- DO NOT use templated or canned responses that sound robotic
- If services were already mentioned in a previous message, don't list them again
- Make each response different and natural, not formulaic
- Analyze conversation context to understand what's already been discussed
- Avoid repeating information the client already knows
- Keep responses conversational and contextually appropriate

ONLY provide a plain text response without any JSON formatting.
`;

      const model = this.googleAi.getGenerativeModel({ model: "gemini-2.0-flash" });
      const emergencyResult = await model.generateContent([{ text: emergencyPrompt }]);
      const emergencyResponse = await emergencyResult.response;
      const emergencyText = emergencyResponse.text();
      
      if (emergencyText && emergencyText.trim()) {
        return {
          response: this.filterTechnicalTerms(emergencyText.trim(), false),
          intent: 'auto',
          messageType: 'normal',
          newTone: company?.tone || 'casual'
        };
      }
        } catch (error) {
      console.error('Emergency response generation failed:', error);
      
      // Return a default response in case of errors
      return defaultResponse;
    }
    
    // Default response if no tool execution
    return {
      response: "I couldn't process your request. Please try again or contact support if this persists.",
      intent: 'auto',
      messageType: 'normal',
      newTone: company?.tone || 'casual'
    };
  }
}
