import { CompanyKnowledge } from '../src/types';
import { MessageContext } from '../../src/services/ai/messageTypes';
import { supabase } from '../../lib/supabase-api';
import twilio from 'twilio';
import mcpServer, { toolHandlers } from '../mcp/server';
import { z } from 'zod';
import { GoogleGenerativeAI } from "@google/generative-ai";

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
  company_id: string;
  description?: string;
  color?: string;
  is_default?: boolean;
  requires_approval?: boolean;
  created_at?: string;
  updated_at?: string;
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
  message?: string;
  needsHuman?: boolean;
  skipResponse?: boolean;
  tool_code?: string;
  tool_parameters?: any;
}

// Add a new interface for alternative times
interface AlternativeTime {
  formattedTime: string;
  formattedDate?: string;
  meetingTime?: string;
}

export class CloudAIService {
  private huggingfaceApiKey: string;
  private supabaseUrl: string;
  private supabaseKey: string;
  private cohereApiKey: string;
  private replicateApiToken: string;
  private googleAiKey: string;
  private googleAi: GoogleGenerativeAI;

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

      // Clean up message history but keep ALL messages, no slicing
      const cleanHistory = (context.messageHistory || [])
        .filter(msg => msg && typeof msg.body === 'string' && msg.body.trim().length > 0)
        .map(msg => ({
          direction: msg.direction,
          body: msg.body.replace(/<[^>]+>|```[\s\S]*?```/g, '').trim()
        }));
        // No .slice(-5) here - we keep the full history
        
      console.log('Clean history (showing last 5 for logging):', JSON.stringify(cleanHistory.slice(-5)));
      console.log(`Total conversation history: ${cleanHistory.length} messages`);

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

      // Fetch client's upcoming and recent meetings for reference
      let clientMeetings = [];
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
            console.log('Client meetings loaded:', clientMeetings.length);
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
            clientMeetings = meetings || [];
            console.log(`Loaded ${clientMeetings.length} meetings for client using fallback`);
          }
          }
        } else {
          console.log('Skipping client meetings fetch for unknown client (clientId is null or unknown)');
        }
      } catch (meetingsError) {
        console.error('Error fetching client meetings:', meetingsError);
      }

      // Find car wash meeting type if it exists
      const carWashType = meetingTypes.find((t: any) => 
        t.name?.toLowerCase().includes('wash') || 
        t.name?.toLowerCase() === 'car wash'
      );
      
      // Use the car wash type ID from your screenshot
      let defaultMeetingTypeId = "";
      // Explicitly search through meeting types
      for (const mt of meetingTypes) {
        if (mt.id === 'e1f65429-28a2-4921-b08c-000fef67bd14') {
          defaultMeetingTypeId = mt.id;
          console.log('Found car wash meeting type by ID:', mt.id, mt.name);
          break;
        } else if (mt.name?.toLowerCase() === 'car wash') {
          defaultMeetingTypeId = mt.id;
          console.log('Found car wash meeting type by name:', mt.id, mt.name);
          break;
        } else if (mt.company_id === context.companyId && defaultMeetingTypeId === "") {
          // If no car wash found yet, take the first meeting type for this company
          defaultMeetingTypeId = mt.id;
        }
      }

      if (defaultMeetingTypeId === "" && meetingTypes.length > 0) {
        defaultMeetingTypeId = meetingTypes[0]?.id || "";
        console.log('Using first available meeting type as fallback:', defaultMeetingTypeId);
      }

      // Use the most appropriate meeting type ID
      const meetingTypeId = carWashType?.id || defaultMeetingTypeId;
      
      console.log('Selected meeting type:', { 
        id: meetingTypeId, 
        name: carWashType?.name || meetingTypes.find((m: any) => m.id === defaultMeetingTypeId)?.name || 'Default',
        availableTypes: meetingTypes.map((t: any) => ({ id: t.id, name: t.name }))
      });

      const quickPrompt = `⚠️ URGENT EXECUTION INSTRUCTIONS ⚠️
THIS SYSTEM REQUIRES YOU TO USE TOOLS IN THIS EXACT ORDER:
1. IF CLIENT IS UNKNOWN (clientId is null) → EXECUTE createClient IMMEDIATELY with info from conversation
2. IF CLIENT WANTS APPOINTMENT → EXECUTE createMeeting IMMEDIATELY
3. ONLY AFTER TOOLS ARE EXECUTED → RESPOND to client with confirmation

You are a helpful text messaging assistant for a business employee managing appointments and inquiries.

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
  tone: 'casual'
}, null, 2)}

Meeting Types:
${JSON.stringify(meetingTypes || [], null, 2)}

Client Appointments:
${JSON.stringify(clientMeetings.map((meeting: any) => ({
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
})), null, 2)}

CONTEXT:
- Business hours: ${company?.business_hours || JSON.stringify({})}
- Company info: ${company?.knowledge?.about || ''}
- Recent conversation:
${cleanHistory.map(m => `${m.direction === 'inbound' ? 'Client' : 'You'}: ${m.body}`).join('\n')}

IMPORTANT - Message Analysis:
1. CAREFULLY distinguish between three types of messages:
   - Availability questions: "Do you have X time available?" "Is X time open?" "Can I get in at X time?"
   - Booking requests: "Book me for X time" "I want to schedule for X time" "I'd like to come in at X time"
   - Booking confirmations: "Yes" "Book that" "Let's do it" "Confirm" "Sounds good" (after you've told them a time is available)
   - Cancellation requests: "Cancel my appointment" "I need to cancel" "I can't make it" "Remove my booking"
   - Rescheduling requests: "Change my appointment" "Reschedule to X time" "Move my booking to X" "Update my time"
   *Obviously all of these are just examples and the way the client will say it to you will be different, so make sure to be flexible and understand the context of the conversation.*
2. Check if requested service is offered:
   - Available services: ${company?.knowledge?.services?.join(', ')}
   - If a client requests a service not listed above, suggest an available service instead

3. For availability questions:
   - Use checkAvailability tool to check if the time is available
   - Respond with whether the time is available

4. For booking requests or booking confirmations:
   - Use createMeeting to book the appointment
   - ALWAYS book when client confirms they want the time slot
   - ALWAYS use the exact meetingTypeId provided (${meetingTypeId})
   - NEVER leave meetingTypeId empty
   
5. For cancellation requests:
   - Use cancelMeeting to cancel an existing appointment
   - Make sure to confirm with the client before cancelling
   - Ask for a reason for cancellation if not provided (can be stored in notes)
   - Reference specific appointment details from the Client Appointments list when confirming
   - If there are multiple appointments, ask which one they want to cancel

6. For rescheduling/changing appointments:
   - Use editMeeting to update an existing appointment
   - For time changes, ensure the new time is clearly specified
   - If client doesn't provide a specific meeting to update, ask them which appointment they want to change
   - Always confirm changes back to the client
   - Reference specific appointment details from the Client Appointments list
   - Only scheduled appointments can be edited (not cancelled or completed ones)

7. For creating a new client:
   -Use createClient to create a new client right away if you can extract their name from history
   -Get all the info you need from the client before creating, and obviously the phone number they are texting you from is their number
   -If the number is unsaved, check conversation history FIRST before asking who it is
   -Only ask for their name if you can't find it in the conversation history
   -IMMEDIATELY EXECUTE the createClient tool as soon as you have a name (either from history or their answer)
   -If createClient fails, DO NOT tell the client about the error - just continue the conversation normally
   -Ask any routine questions you need AFTER creating the client, not before

8. For unknown clients:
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
4. Use Jeff Winger as name ONLY if they said that's their name - don't assume it
5. DO NOT tell them "I don't have your information" or expose system limitations
6. If a tool fails, NEVER expose that to the client - continue conversation naturally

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

1. checkAvailability - Check if a time slot is available
Parameters:
- companyId (string, required): "${context.companyId}"
- meetingTime (ISO date string in UTC, required): When client mentions times (like "2pm today"), convert from ${company?.city} time to UTC based on the company's location. Make sure to account for Daylight Saving Time (DST) if applicable in that location.
- duration (number in minutes, optional): Default to 60

2. createMeeting - Book a new appointment directly
Parameters:
- companyId (string, required): "${context.companyId}"
- clientId (string, required): "${context.clientId}" - MUST be created first if null
- meetingTypeId (string, required): "${meetingTypeId}" (IMPORTANT: use this exact UUID, do NOT leave empty)
- meetingTime (ISO date string in UTC, required): When client mentions times, convert from ${company?.city}, ${company?.country} local time to UTC based on the company's location. Make sure to account for Daylight Saving Time (DST) if applicable in that location.
- title (string, required): "[APPROPRIATE_SERVICE_TITLE]"
- duration (number in minutes, optional): Default to 60

3. cancelMeeting - Cancel an existing appointment
Parameters:
- companyId (string, required): "${context.companyId}"
- meetingId (string, required): Get this from recent conversation context or ask the client which appointment they want to cancel
- notes (string, optional): Reason for cancellation

4. editMeeting - Update an existing appointment
Parameters:
- companyId (string, required): "${context.companyId}"
- meetingId (string, required): Get this from recent conversation context or ask the client which appointment they want to update
- meetingTime (string, optional): New time for the appointment (ISO date string in UTC)
- duration (number in minutes, optional): New duration
- title (string, optional): New title/service
- status (string, optional): New status ('scheduled', 'completed', 'cancelled', 'no_show')
- notes (string, optional): Additional notes

5. ⚠️ HIGHEST PRIORITY - createClient - EXECUTE THIS TOOL IMMEDIATELY when clientId is null (${context.clientId === null})
Parameters:
- companyId (string, required): "${context.companyId}"
- name (string, required): Extract from conversation 
- phone (string, required): "${(context as any).fromNumber}"

6. For clarification or simple responses:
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
- I'm pretty sure you are smart, so you can infer some things the client is asking or wants, or if they are just casually texting you you can hear them out you know? Never perform an action without gathering all you need. 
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

⚠️ FINAL CHECK BEFORE RESPONDING:
1. If clientId is null (${context.clientId === null}) and you know the client's name from conversation (${this.extractNameFromHistory(cleanHistory)}), you MUST execute createClient tool NOW.
2. After creating client, if client requested a booking, you MUST execute createMeeting tool before responding.
3. DO NOT tell the client to wait or that you're checking something unless you're ACTUALLY calling a tool.
4. EXECUTE REQUIRED TOOLS NOW - tools are: createClient, createMeeting, checkAvailability, cancelMeeting, editMeeting`;


      console.log('Sending prompt to AI...');

      try {
        console.log('Sending prompt to Gemini...');
        const model = this.googleAi.getGenerativeModel({ model: "gemini-2.0-flash" });
        const result = await model.generateContent([
          { text: quickPrompt }
        ]);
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
          console.error('Invalid response format received:', aiResponse);
          return {
            response: "I'm having trouble processing that request. Let me try again.",
            intent: 'auto',
            messageType: 'error',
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
            // Ensure required parameters are present and properly typed
            if (normalizedResponse.tool === 'checkAvailability') {
              const params = normalizedResponse.parameters as CheckAvailabilityParams;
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
            } else if (normalizedResponse.tool === 'createMeeting') {
              const params = normalizedResponse.parameters as CreateMeetingParams;
              const required: Array<keyof CreateMeetingParams> = ['companyId', 'clientId', 'meetingTypeId', 'meetingTime', 'title'];
              if (!required.every(param => param in params)) {
                throw new Error('Missing required parameters for createMeeting');
              }
              
              // Check for empty or placeholder meeting type IDs and fix them
              if (!params.meetingTypeId || 
                  params.meetingTypeId === 'appropriate-id-from-meeting-types-list' || 
                  params.meetingTypeId === '[MEETING_TYPE_ID]' ||
                  !params.meetingTypeId.match(/^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i)) {
                console.warn('Detected invalid meetingTypeId:', params.meetingTypeId);
                
                // FORCE USE CAR WASH TYPE - directly use e1f65429-28a2-4921-b08c-000fef67bd14 if available
                const carWashId = 'e1f65429-28a2-4921-b08c-000fef67bd14';
                const carWashExists = meetingTypes.some((t: any) => t.id === carWashId);
                
                if (carWashExists) {
                  console.log('Using exact car wash ID:', carWashId);
                  params.meetingTypeId = carWashId;
                  params.title = "Car wash";
                }
                // Otherwise proceed with usual matching logic
                else {
                  // Extract service name from the title or message
                  const serviceNameFromTitle = params.title?.toLowerCase() || '';
                  const serviceNameFromPrompt = prompt.toLowerCase();
                  
                  // Try to find matching meeting type based on service mentioned in the conversation
                  let matchedServiceType = null;
                  
                  // First check for car wash specifically
                  if (serviceNameFromTitle.includes('wash') || serviceNameFromPrompt.includes('wash')) {
                    matchedServiceType = meetingTypes.find((t: any) => 
                      t.name?.toLowerCase().includes('wash') || 
                      t.name?.toLowerCase().includes('car')
                    );
                  }
                  
                  // Check for other services
                  if (!matchedServiceType) {
                    // Try to match with any service name in title
                    const knownServices = [
                      'wash', 'detail', 'detailing', 'consultation', 'clean', 'cleaning', 
                      'appointment', 'service', 'maintenance'
                    ];
                    
                    for (const service of knownServices) {
                      if (serviceNameFromTitle.includes(service) || serviceNameFromPrompt.includes(service)) {
                        matchedServiceType = meetingTypes.find((t: any) => 
                          t.name?.toLowerCase().includes(service)
                        );
                        if (matchedServiceType) break;
                      }
                    }
                  }
                  
                  // If we found a matching service type, use that
                  if (matchedServiceType?.id) {
                    console.log('Found matching service type:', matchedServiceType.name, matchedServiceType.id);
                    params.meetingTypeId = matchedServiceType.id;
                    // Also update the title if it seems generic
                    if (params.title === '[APPROPRIATE_SERVICE_TITLE]' || !params.title) {
                      params.title = matchedServiceType.name;
                    }
                  }
                  // Otherwise use car wash type if available
                  else if (carWashType?.id) {
                    console.log('Using car wash meeting type:', carWashType.id);
                    params.meetingTypeId = carWashType.id;
                    if (params.title === '[APPROPRIATE_SERVICE_TITLE]' || !params.title) {
                      params.title = carWashType.name;
                    }
                  } 
                  // Otherwise use first available meeting type
                  else if (meetingTypes.length > 0) {
                    console.log('Using first available meeting type:', meetingTypes[0].id);
                    params.meetingTypeId = meetingTypes[0].id;
                    if (params.title === '[APPROPRIATE_SERVICE_TITLE]' || !params.title) {
                      params.title = meetingTypes[0].name;
                    }
                  } 
                  // If still no meeting type, use a hardcoded ID as last resort
                  else if (context.companyId === 'acf41421-1e71-437a-a0ee-c26882708ecb') {
                    // This is a last resort fallback for the specific company we're working with
                    params.meetingTypeId = 'e1f65429-28a2-4921-b08c-000fef67bd14'; // Car wash ID from the screenshot
                    params.title = "Car wash";
                    console.log('Using hardcoded car wash ID as last resort:', params.meetingTypeId);
                  }
                  // If still no meeting type, throw an error
                  else {
                    throw new Error('No valid meeting type found. Please try again.');
                  }
                }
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
          if (normalizedResponse.needsHuman) {
            return {
              response: normalizedResponse.message || "",
              intent: 'needs_human',
              messageType: 'normal',
              newTone: 'casual'
            };
          }

          if (normalizedResponse.tool && normalizedResponse.parameters) {
            // Validate and fix timezone conversion if needed
            this.validateAndFixTimezoneConversion(normalizedResponse, prompt, company);
            
            const handler = toolHandlers[normalizedResponse.tool];
            if (handler) {
              console.log(`Executing tool: ${normalizedResponse.tool}`, normalizedResponse.parameters);
              const toolResult = await handler(normalizedResponse.parameters, {});
              console.log('Tool result:', JSON.stringify(toolResult));
              
              // ADD THIS: Crafting follow-up prompt for tool execution feedback
              const toolFeedbackPrompt = `
Previous message: ${prompt}

You executed the tool ${normalizedResponse.tool} with parameters:
${JSON.stringify(normalizedResponse.parameters, null, 2)}

The tool returned this result:
${JSON.stringify(toolResult, null, 2)}

CRITICAL INSTRUCTIONS:
1. DO NOT mention technical errors or system issues to the client
2. If the tool had isError=true, do NOT mention this problem to the client
3. Continue the conversation naturally and in a friendly tone
4. For createClient errors, just acknowledge their message and continue normally
5. For meeting booking errors, suggest looking at other times without mentioning errors
6. The client should NEVER know that a system error occurred

If another tool is needed, respond with a JSON containing "tool" and "parameters".
If no more tools are needed, respond with a JSON containing "message" for the client that:
- Is friendly and conversational
- Doesn't mention any technical issues
- Continues the conversation naturally
- Uses a casual tone matching previous messages
- Keeps the response under 160 characters

Ensure your response is a SINGLE, valid JSON object.
`;

              // Execute follow-up prompt to get next action after tool execution
              console.log('Sending tool feedback prompt to get next action...');
              
              try {
                const model = this.googleAi.getGenerativeModel({ model: "gemini-2.0-flash" });
                const toolFeedbackResult = await model.generateContent([
                  { text: toolFeedbackPrompt }
                ]);
                
                const toolFeedbackResponse = await toolFeedbackResult.response;
                const toolFeedbackText = toolFeedbackResponse.text();
                
                if (!toolFeedbackText) {
                  throw new Error('No tool feedback response');
                }
                
                console.log('Raw tool feedback response:', toolFeedbackText);
                
                // Parse the tool feedback response
                const parsedToolFeedback: ParsedAIResponse = JSON.parse(
                  toolFeedbackText
                    .replace(/```json\s*|\s*```/g, '')
                    .replace(/^[^{]*({[\s\S]*})[^}]*$/, '$1')
                    .trim()
                );

                // Check if another tool execution is needed
                if (parsedToolFeedback.tool && parsedToolFeedback.parameters) {
                  console.log('Another tool execution required:', parsedToolFeedback.tool);
                  // Recursively execute the next tool
                  return this.executeToolAndGetResponse(parsedToolFeedback, prompt, company);
                } else if (parsedToolFeedback.message) {
                  // Final response to client
                  return {
                    response: this.filterTechnicalTerms(parsedToolFeedback.message),
                    intent: 'scheduling',
                    messageType: 'normal',
                    newTone: 'casual'
                  };
                }
              } catch (toolFeedbackError) {
                console.error('Error getting tool feedback:', toolFeedbackError);
                // Continue with original flow if tool feedback fails
              }
              
              // Skip sending intermediate responses for availability checks
              if (normalizedResponse.tool === 'checkAvailability' && normalizedResponse.skipResponse) {
                // Parse availability result
                const availabilityData = JSON.parse(toolResult.content[0].text);
                console.log('Availability data:', availabilityData);
                
                // Update the follow-up prompt to explicitly handle time conversion
                const followUpPrompt = `
Previous message from client: "${prompt}"

checkAvailability tool returned:
${JSON.stringify(availabilityData, null, 2)}

IMPORTANT TIME CONVERSION INSTRUCTIONS:
- The client asked about "${prompt}" which refers to ${prompt.match(/\d+\s*(?:am|pm)/i)?.[0] || 'a specific time'} in ${company?.city} local time
- Your response should use the client's local time (${company?.city} time), NOT UTC time
- When converting between local time and UTC, account for Daylight Saving Time (DST) if it's currently in effect in ${company?.city}, ${company?.country}
- Reference the exact time the client asked about in your response

Based on this availability result, generate a natural response to the client. 
The 'available' field is ${availabilityData.available}. This is the source of truth.
If available=true, tell them "${prompt}" IS available and ask if they'd like to book it.
If available=false, tell them "${prompt}" is NOT available and suggest alternatives.

Keep your response under 160 characters and use a ${company?.tone || 'casual'} tone.
ONLY respond with a JSON object: { "message": "your response here" }`;

                console.log('Sending availability follow-up prompt to AI...');
                
                const model = this.googleAi.getGenerativeModel({ model: "gemini-2.0-flash" });
                const followUpResult = await model.generateContent([
                  { text: followUpPrompt }
                ]);
                const followUpResponse = await followUpResult.response;

                const followUpResponseText = followUpResponse.text();
                if (!followUpResponseText) {
                  throw new Error('No follow-up response from Gemini');
                }

                let cleanFollowUpText = followUpResponseText.trim();
                
                // Clean up follow-up response
                cleanFollowUpText = cleanFollowUpText
                  .replace(/```json\s*|\s*```/g, '')
                  .replace(/^[^{]*({[\s\S]*})[^}]*$/, '$1')
                  .trim();
                
                // Extract JSON with regex
                const followUpJsonMatch = cleanFollowUpText.match(/\{(?:[^{}]|(?:\{[^{}]*\}))*\}/g);
                if (followUpJsonMatch) {
                  cleanFollowUpText = followUpJsonMatch[0];
                } else if (!cleanFollowUpText.startsWith('{')) {
                  throw new Error('Invalid follow-up response format');
                }
                
                // Balance JSON
                let balancedFollowUpJSON = cleanFollowUpText;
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
                      response: this.filterTechnicalTerms(followUpParsed.message),
                      intent: 'scheduling',
                      messageType: 'normal',
                      newTone: company?.tone || 'casual'
                    };
                  }
                } catch (followUpError) {
                  console.error('Error parsing follow-up JSON:', followUpError);
                  throw followUpError;
                }
              }
              
              // IMPORTANT: Always use AI to generate a response regardless of the scenario
              // No hardcoded responses - we always want to leverage the AI
              const followUpPrompt = `
Previous message: ${prompt}

Tool ${normalizedResponse.tool} returned:
${JSON.stringify(toolResult, null, 2)}

Generate a natural, casual response under 160 characters about the booking that was just created.
Be specific about the service type and time if available in the tool result.
ONLY respond with a JSON object: { "message": "your response here" }
`;

              console.log('Sending follow-up prompt to AI...');
              
              const model = this.googleAi.getGenerativeModel({ model: "gemini-2.0-flash" });
              const followUpResult = await model.generateContent([
                { text: followUpPrompt }
              ]);
              const followUpResponse = await followUpResult.response;

              const followUpResponseText = followUpResponse.text();
              if (!followUpResponseText) {
                throw new Error('No follow-up response from Gemini');
              }

              let cleanFollowUpText = followUpResponseText.trim();
              
              // Clean up follow-up response
              cleanFollowUpText = cleanFollowUpText
                .replace(/```json\s*|\s*```/g, '')
                .replace(/^[^{]*({[\s\S]*})[^}]*$/, '$1')
        .trim();

              // Extract JSON with regex
              const followUpJsonMatch = cleanFollowUpText.match(/\{(?:[^{}]|(?:\{[^{}]*\}))*\}/g);
              if (followUpJsonMatch) {
                cleanFollowUpText = followUpJsonMatch[0];
              } else if (!cleanFollowUpText.startsWith('{')) {
                throw new Error('Invalid follow-up response format');
              }
              
              // Balance JSON
              let balancedFollowUpJSON = cleanFollowUpText;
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
                    response: this.filterTechnicalTerms(followUpParsed.message),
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

          if (normalizedResponse.message && normalizedResponse.message.trim().length > 0) {
            return {
              response: this.filterTechnicalTerms(normalizedResponse.message),
              intent: 'scheduling',
              messageType: 'normal',
              newTone: 'casual'
            };
          }
          
          // If there's no message included with the tool call, add a default one
          if (!normalizedResponse.message || normalizedResponse.message.trim().length === 0) {
            normalizedResponse.message = "I'm working on that for you right now!";
          }
          
          return {
            response: this.filterTechnicalTerms(normalizedResponse.message),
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
        },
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

  // Fix timezone validation function to remove hardcoded timezone calculations
  private validateAndFixTimezoneConversion(parsedResponse: ParsedAIResponse, prompt: string, company: any): void {
    if (!parsedResponse?.parameters?.meetingTime || !company?.city) return;
    
    // Extract the time mentioned in the prompt (2pm, 3pm, etc.)
    const timeMatch = prompt.match(/(\d+)\s*(?:am|pm)/i);
    if (!timeMatch) return;
    
    console.log('Timezone validation running for:', {
      company: {
        city: company?.city,
        country: company?.country
      },
      promptTime: timeMatch[0],
      meetingTime: parsedResponse.parameters.meetingTime
    });

    // Note: We're not applying any timezone conversion here
    // The AI model should determine the correct timezone offset based on location
    // And external timezone services should be used for accurate conversions
  }

  private extractNameFromHistory(history: any[]): string {
    for (const msg of history) {
      if (msg.direction === 'inbound') {
        const nameMatch = msg.body.match(/(?:I'm|I am|My name is|name's)\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)/i);
        if (nameMatch) return nameMatch[1];
        
        const lastNameMatch = msg.body.match(/last name is\s+([A-Za-z]+)/i);
        if (lastNameMatch) {
          const firstNameMessages = history.filter(m => 
            m.direction === 'inbound' && 
            (m.body.includes("I'm") || m.body.includes("I am")));
          if (firstNameMessages.length > 0) {
            const firstNameMatch = firstNameMessages[0].body.match(/(?:I'm|I am)\s+([A-Za-z]+)/i);
            if (firstNameMatch) return `${firstNameMatch[1]} ${lastNameMatch[1]}`;
          }
          return lastNameMatch[1];
        }
      }
    }
    
    // If we couldn't find a direct name declaration, look for AI responses addressing the client
    for (const msg of history) {
      if (msg.direction === 'outbound') {
        const addressMatch = msg.body.match(/(?:Hey|Hi|Hello|Thanks),\s+([A-Za-z]+)(?:\s+[A-Za-z]+)?[!,.]/i);
        if (addressMatch) return addressMatch[1];
        
        // Match patterns like "Jeff Winger" in responses
        const nameMatch = msg.body.match(/([A-Za-z]+\s+[A-Za-z]+)(?:!|,|\.|is\s+locked)/i);
        if (nameMatch) return nameMatch[1];
      }
    }
    
    return "Unknown";
  }

  private async executeToolAndGetResponse(parsedToolFeedback: ParsedAIResponse, prompt: string, company: any): Promise<AIResponse> {
    // Call the appropriate tool based on parsedToolFeedback
    if (parsedToolFeedback.tool && parsedToolFeedback.parameters && toolHandlers[parsedToolFeedback.tool]) {
      const toolResult = await toolHandlers[parsedToolFeedback.tool](parsedToolFeedback.parameters, {});
      console.log(`Tool ${parsedToolFeedback.tool} execution result:`, toolResult);
      
      // Return a response based on the tool result
      return {
        response: parsedToolFeedback.message || `I've completed the ${parsedToolFeedback.tool} action for you.`,
        intent: 'scheduling',
        messageType: 'normal',
        newTone: 'casual'
      };
    }
    
    // Default response if no tool execution
    return {
      response: parsedToolFeedback.message || "I'll help you with that right away.",
      intent: 'auto',
      messageType: 'normal',
      newTone: 'casual'
    };
  }

  private extractClientNameFromContext(context: MessageContext): string | null {
    // Try to extract from message history
    if (context.messageHistory && context.messageHistory.length > 0) {
      return this.extractNameFromHistory(context.messageHistory);
    }
    return null;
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
    
    return parsedResponse;
  }

  private filterTechnicalTerms(response: string): string {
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
    
    return response;
  }
}