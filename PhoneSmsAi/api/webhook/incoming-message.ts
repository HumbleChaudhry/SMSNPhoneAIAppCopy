import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import getRawBody from 'raw-body';
import querystring from 'querystring';
import { supabase } from '../../lib/supabase-api';
import { MessageContext } from '../../src/services/ai/messageTypes';
// Import EmbeddingService dynamically to prevent loading React Native dependencies
// import { EmbeddingService } from '../../src/services/embeddings';
import { createClient } from '@supabase/supabase-js';
import { CloudAIService } from '../../api/ai/cloudAI';
import { Expo, ExpoPushMessage } from 'expo-server-sdk';

// Removed AISchedulingService import as it uses React Native dependencies
// We don't use this service in the webhook handler anyway

// Disable Vercel's automatic body parsing
export const config = {
  api: {
    bodyParser: false,
  }
};

// Add type for new client
interface NewClient {
  id: string;
  name: string;
  company_id: string;
  phone: string;
  status: string;
  chat_theme: {
    headerBackground: string;
    bubbleOutgoing: string;
    bubbleIncoming: string;
    textOutgoing: string;
    textIncoming: string;
    background: string;
  };
  normalized_phone: string;
}

// Add type for Twilio webhook body
interface TwilioWebhookBody {
  From: string;
  To: string;
  Body: string;
  MessageSid: string;
  SmsStatus: string;
  [key: string]: string | undefined;  // Allow other Twilio fields
}

// Add interface for client data
interface ClientData {
  id: string;
  name?: string;
  company_id: string;
}

// Add interfaces at the top with other interfaces
interface CompanyService {
  name: string;
  aliases?: string[];
  description?: string;
  duration?: number;
}

interface AppointmentResult {
  error?: string;
  success?: boolean;
  appointmentId?: string;
  service?: string;
  date?: string;
  requestedService?: string;
  shouldSendConfirmation?: boolean;
}

// Add helper function at the top
function normalizePhoneNumber(phone: string): string {
  // Remove all non-digits
  const digits = phone.replace(/\D/g, '');
  
  // If it's a 10-digit number starting with 4 (no country code)
  if (digits.length === 10) {
    return `+1${digits}`;
  }
  
  // If it's an 11-digit number starting with 1
  if (digits.length === 11 && digits.startsWith('1')) {
    return `+${digits}`;
  }
  
  // If it already has + prefix
  if (phone.startsWith('+')) {
    return phone;
  }
  
  return `+${digits}`; // Add + prefix if not present
}

// Create Expo SDK client
const expo = new Expo();

// Replace the sendHumanAttentionNotification function
async function sendHumanAttentionNotification(clientData: ClientData, companyName: string) {
  try {
    console.log('Sending human attention notification for client:', clientData.id);
    
    // Get client name
    const clientName = clientData.name || 'Unknown Client';
    
    // Get all push tokens from the database
    const { data: pushTokens, error } = await supabase
      .from('push_tokens')
      .select('token, user_id')
      .eq('active', true);

    if (error) {
      console.error('Error fetching push tokens:', error);
      return;
    }

    if (!pushTokens || pushTokens.length === 0) {
      console.log('No active push tokens found');
      return;
    }

    // Create the notification title and body
    const title = `${clientName}: Needs Human Attention`;
    const body = 'A conversation has been flagged for human attention';
    const notificationData = {
      clientId: clientData.id,
      needsHumanAttention: true,
      companyId: clientData.company_id
    };

    // Create the messages to send
    const messages: ExpoPushMessage[] = [];
    
    for (const tokenRecord of pushTokens) {
      // Check that the token is valid
      if (!Expo.isExpoPushToken(tokenRecord.token)) {
        console.error(`Invalid Expo push token: ${tokenRecord.token}`);
        continue;
      }

      // Create a message for this token
      messages.push({
        to: tokenRecord.token,
        sound: 'default',
        title,
        body,
        data: {
          ...notificationData,
          timestamp: new Date().toISOString(),
        },
        priority: 'high',
      });
    }

    // Send the messages
    const chunks = expo.chunkPushNotifications(messages);
    const tickets = [];

    for (const chunk of chunks) {
      try {
        const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
      } catch (error) {
        console.error('Error sending push notification chunk:', error);
      }
    }
    
    console.log(`✅ Human attention notification sent to ${tickets.length} devices`);
  } catch (error) {
    console.error('Failed to send human attention notification:', error);
    // Don't throw error, just log it - we don't want to interrupt the main flow
  }
}

// Helper function to get active companies bypassing RLS
async function getActiveCompanies() {
  try {
    console.log('Attempting to fetch active companies using security definer function...');
    const { data, error } = await supabase
      .rpc('find_active_companies')
      .limit(10);
    
    if (error) {
      console.error('Error fetching active companies with security definer function:', error);
      return null;
    }
    
    console.log(`Found ${data?.length || 0} active companies using security definer function`);
    return data as Array<{ id: string, name: string, status: string }>;
  } catch (error) {
    console.error('Error in getActiveCompanies function:', error);
    return null;
  }
}

// Find company by Twilio phone number
const findCompanyByPhone = async (twilioNumber: string): Promise<any> => {
  console.log('Looking up company by Twilio phone number:', twilioNumber);
  
  try {
    // Use the new security definer function to find company by Twilio number
    const { data: company, error } = await supabase
      .rpc('find_company_by_twilio_number', { twilio_number: twilioNumber })
      .single();
    
    if (company && typeof company === 'object' && 'name' in company) {
      console.log(`Found company for Twilio number ${twilioNumber}:`, company.name);
      return company;
    }
    
    // If no company is found, try to find any active company
    console.log('No company found for this Twilio number, attempting to find any active company');
    
    const { data: activeCompanies } = await supabase
      .from('companies')
      .select('id, name, twilio_phone_number')
      .eq('status', 'active')
      .not('twilio_phone_number', 'is', null)
      .limit(1);
    
    if (activeCompanies && activeCompanies.length > 0) {
      console.log('Found active company with phone number:', activeCompanies[0].name);
      return activeCompanies[0];
    }
    
    console.log('No company found with a valid Twilio number');
    return null;
  } catch (err) {
    console.error('Error finding company by phone:', err);
    return null;
  }
};

function analyzeClientTone(messages: string): 'professional' | 'friendly' | 'casual' {
  const casualMarkers = /hey|yo|sup|yeah|nah|gonna|cuh|bro|man|whip|gon|let's|!+/i;
  const formalMarkers = /hello|please|kindly|would you|could you|sincerely|regards/i;
  
  // If message has multiple exclamation marks or slang, it's definitely casual
  if (messages.includes('!') || casualMarkers.test(messages)) return 'casual';
  if (formalMarkers.test(messages)) return 'professional';
  return 'friendly';
}

// Function to extract date, time, service type and store appointment in database
async function storeAppointment(clientId: string, companyId: string, message: string) {
  console.log('=== STORING APPOINTMENT ===');
  
  // Extract service type from message
  const serviceMatch = message.match(/\b(car wash|wash|detail|full detail|interior|exterior)\b/i);
  const requestedService = serviceMatch ? 
    serviceMatch[0].charAt(0).toUpperCase() + serviceMatch[0].slice(1).toLowerCase() : 
    'Car Wash';

  // Extract day and time
  const dayMatch = message.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i);
  const timeMatch = message.match(/(\d{1,2})(:\d{2})?\s*(am|pm)/i);
  
  if (!dayMatch || !timeMatch) {
    console.error('Could not extract day or time from message');
    return { 
      error: 'Missing appointment details',
      requestedService 
    };
  }

  const day = dayMatch[1].toLowerCase();
  const hour = parseInt(timeMatch[1], 10);
  const minute = timeMatch[2] ? parseInt(timeMatch[2].substring(1), 10) : 0;
  const period = timeMatch[3].toLowerCase();

  // First, try to find an existing meeting type for this service
  const { data: existingTypes, error: typeError } = await supabase
    .from('meeting_types')
    .select('*')
    .eq('company_id', companyId)
    .ilike('name', requestedService)
    .single();

  let meetingTypeId;
  
  if (typeError) {
    // Create a new meeting type for this service
    const { data: newType, error: createError } = await supabase
      .from('meeting_types')
      .insert({
        company_id: companyId,
        name: requestedService,
        description: `${requestedService} service`,
        duration: 60, // Default duration
        color: '#4CAF50',
        is_default: false,
        requires_approval: false
      })
      .select()
      .single();

    if (createError) {
      console.error('Error creating meeting type:', createError);
      return { error: 'Failed to create service type' };
    }
    
    meetingTypeId = newType.id;
  } else {
    meetingTypeId = existingTypes.id;
  }

  // Get company timezone
  const { data: companyResult } = await supabase
    .from('companies')
    .select('city, country')
    .eq('id', companyId)
    .single();

  // Create a mutable copy that we can modify
  let companyInfo = { 
    city: companyResult?.city || '', 
    country: companyResult?.country || '' 
  };

  // Calculate appointment date/time
  const today = new Date();
  const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayIndex = daysOfWeek.indexOf(day);
  
  if (dayIndex === -1) {
    console.error(`Invalid day: ${day}`);
    return { error: 'Invalid day' };
  }
  
  let targetDate = new Date();
  const todayDayIndex = targetDate.getDay();
  
  // Calculate days to add to get to the requested day
  let daysToAdd = dayIndex - todayDayIndex;
  if (daysToAdd <= 0) {
    daysToAdd += 7;
  }
  
  targetDate.setDate(today.getDate() + daysToAdd);
  
  // Set the time
  let hourAdjusted = hour;
  if (period === 'pm' && hour < 12) {
    hourAdjusted += 12;
  } else if (period === 'am' && hour === 12) {
    hourAdjusted = 0;
  }

  // Create the appointment date in the company's timezone
  const localDate = new Date(
    targetDate.getFullYear(),
    targetDate.getMonth(),
    targetDate.getDate(),
    hourAdjusted,
    minute,
    0,
    0
  );

  // Convert to UTC for storage
  const formattedDate = localDate.toISOString();
  
  try {
    // Insert the meeting
    const meetingData = {
      client_id: clientId,
      company_id: companyId,
      meeting_time: formattedDate,
      duration: 60,
      title: `${requestedService} appointment`,
      status: 'scheduled',
      notes: message,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      meeting_type_id: meetingTypeId,
      is_virtual: false,
      location: 'On-site' // Default location
    };

    const { data, error } = await supabase
      .from('meetings')
      .insert(meetingData)
      .select('id')
      .single();
    
    if (error) {
      console.error('Error storing appointment:', error);
      return { error: 'Failed to store appointment' };
    }
    
    console.log(`✅ Successfully stored appointment with ID: ${data.id}`);
    return { 
      success: true, 
      appointmentId: data.id, 
      service: requestedService, 
      date: formattedDate,
      shouldSendConfirmation: true
    };
  } catch (error) {
    console.error('Error storing appointment:', error);
    return { error: 'Database error' };
  }
}

/**
 * Generates an AI response for an incoming message
 */
async function generateAIResponseForMessage(
  messageBody: string,
  fromNumber: string,
  clientData: any,
  company: any,
  messageHistory: { body: string; direction: 'inbound' | 'outbound'; timestamp: string }[],
  toNumber: string
) {
  console.log('Building context for AI response...');
  // DEFINE CLIENT ID PROPERLY BEFORE USING IT
  // Extract clientId from clientData before generating requirements
  const clientId = clientData && clientData.id && !clientData.id.startsWith('unknown-') 
    ? clientData.id 
    : null;

  // Now use the defined clientId variable in your requirements and AI context
  const requirements = `
  CRITICAL REQUIREMENTS:
  ${clientId === null ? "- THIS IS AN UNKNOWN CLIENT. You MUST ask for their name and use the createClient tool BEFORE performing any actions like scheduling appointments or bookings." : ""}
  - ALWAYS run checkAvailability BEFORE creating a meeting - never skip this step!
  - When booking appointments, use the EXACT date and time the client requested
  - Don't mention AI, machine learning, or language models.
  
  BOOKING SEQUENCE - FOLLOW THIS ORDER:
  1. For unknown clients (clientId is null), first use createClient to create a client record
  2. ALWAYS use getMeetingTypes to get available service types before booking
  3. ALWAYS use checkAvailability to verify time slot is available
  4. Only if time is available, use createMeeting with a valid meetingTypeId from getMeetingTypes
  
  NEVER run createMeeting without first running checkAvailability and getMeetingTypes.
  // rest of requirements...
  `;

  // Create a function to send interim messages to the client
  const sendInterimMessage = async (response: any) => {
    if (!response || !response.response) return;
    
    console.log('Sending interim message to client:', response.response);
    
    try {
      // Create Twilio client
      const twilioClient = twilio(
        process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE!,
        process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE!
      );
      
      // Send the message
      const messageOptions = {
        to: fromNumber,
        from: toNumber,
        body: response.response
      };
      
      // Send the message via Twilio
      const twilioResponse = await twilioClient.messages.create(messageOptions);
      console.log('✅ Twilio interim message sent:', twilioResponse.sid);
      
      // Before storing the message, check if we have a client with this phone number
      let messageClientId = clientId;
      
      if (!messageClientId) {
        // Try to find client by phone number using our security definer function
        const { data: foundClient, error: clientLookupError } = await supabase
          .rpc('find_client_by_phone_number', {
            phone_number: fromNumber,
            company_id_param: company.id
          })
          .single();
        
        if (foundClient && typeof foundClient === 'object' && 'id' in foundClient && foundClient.id) {
          console.log(`Found existing client ${foundClient.id} for phone ${fromNumber}, associating message`);
          messageClientId = foundClient.id;
        } else {
          console.log(`No client found for phone ${fromNumber}, message will have null client_id`);
          messageClientId = null;
        }
      }
      
      // Store the outgoing message in the database
      const { data: storedMessage, error: storeError } = await supabase
        .from('messages')
        .insert({
          body: response.response,
          client_id: messageClientId,
          company_id: company.id,
          direction: 'outbound',
          message_id: twilioResponse.sid,
          status: 'sent',
          from_number: toNumber,
          to_number: fromNumber,
          created_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (storeError) {
        console.error('Error storing interim outgoing message:', storeError);
      }
    } catch (error) {
      console.error('Error sending interim message:', error);
    }
  };

  // Build the context with the properly defined clientId
  const context = {
    clientId,  // This will now be properly defined
    clientName: clientData.name,
    companyId: company.id,
    fromNumber: fromNumber,
    toNumber: toNumber,
    messageBody: messageBody,
    fromCountry: 'unknown',
    fromCity: 'unknown',
    client: clientData,
    company: company,
    messageHistory: messageHistory,
    // Add the sendInterimMessage function to the context
    sendInterimMessage
  };

  // Generate AI response
  const aiService = new CloudAIService();
  return await aiService.generateResponse(messageBody, context);
}

// Create a simplified version of EmbeddingService for server-side use
class ServerEmbeddingService {
  async similaritySearch(query: string, companyId: string): Promise<any[]> {
    console.log('Using server-side embedding service (simplified)');
    // Return empty results to avoid React Native dependencies
    return [];
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  console.log('=== INCOMING MESSAGE WEBHOOK START ===');
  console.log('Request headers:', req.headers);

  try {
    // Get and parse the raw body
    const rawBody = await getRawBody(req, { encoding: 'utf8' });
    console.log('Raw body:', rawBody);

    const parsedBody = querystring.parse(rawBody) as unknown as TwilioWebhookBody;
    console.log('Parsed body:', parsedBody);

    // Validate Twilio request
    const twilioSignature = req.headers['x-twilio-signature'] as string;
    const url = 'https://phone-sms-ai.vercel.app/api/webhook/incoming-message';
    console.log('Validating Twilio request:', { twilioSignature, url });

    const isValid = twilio.validateRequest(
        process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE!,
      twilioSignature,
      url,
        { ...parsedBody }
    );

    if (!isValid) {
      console.error('Invalid Twilio signature');
      return res.status(401).json({ error: 'Invalid signature' });
    }
    console.log('✅ Twilio signature validated');

    const { From: from, Body: body, MessageSid: messageId } = parsedBody;
    
    // Ensure these values are defined and are strings
    const fromNumber: string = typeof from === 'string' ? from : '';
    const messageBody: string = typeof body === 'string' ? body : '';
    const messageSid: string = typeof messageId === 'string' ? messageId : '';
    
    console.log('Extracted message details:', { 
      from: fromNumber, 
      messageId: messageSid, 
      bodyLength: messageBody.length 
    });
    
    if (!fromNumber || !messageBody || !messageSid) {
      throw new Error('Missing required fields from Twilio webhook');
    }

    // Check for duplicate message
    console.log('Checking for duplicate message:', messageSid);
    const { data: existingMessage } = await supabase
      .from('messages')
      .select('id')
      .eq('message_id', messageSid)
      .single();

    if (existingMessage) {
      console.log('Duplicate message received, skipping:', messageSid);
      return res.status(200).send('<Response></Response>');
    }
    console.log('✅ No duplicate message found');

    // First, look up the company based on the Twilio number that received the message
    console.log('Looking up company by Twilio number:', parsedBody.To);
    const companyFromPhone = await findCompanyByPhone(parsedBody.To);
    
    // Declare activeCompanies variable to use throughout the function
    let activeCompanies: Array<{ id: string, name: string, status: string }> | null = null;
    
    if (!companyFromPhone) {
      console.log('Company not found by Twilio number. Falling back to any active company...');
      activeCompanies = await getActiveCompanies();
      
      if (!activeCompanies || activeCompanies.length === 0) {
        throw new Error('No active company found');
      }
      
      console.log(`Using first active company: ${activeCompanies[0].name} (${activeCompanies[0].id})`);
    } else {
      console.log(`Found company by Twilio number: ${companyFromPhone.name} (${companyFromPhone.id})`);
    }
    
    // Get or create client
    console.log('Looking up client by phone:', fromNumber);
    let clientData: ClientData;
    
    // Use security definer function to find client by phone number
    const { data: existingClient, error: clientLookupError } = await supabase
      .rpc('find_client_by_phone_number', {
        phone_number: fromNumber,
        company_id_param: companyFromPhone ? companyFromPhone.id : (activeCompanies && activeCompanies.length > 0 ? activeCompanies[0].id : null)
      })
      .single();

    if (existingClient) {
      console.log('Found existing client:', existingClient);
      clientData = existingClient as ClientData;
    } else {
      // Instead of automatically creating a new client, use the company id from the To number
      console.log('Client not found. Using unknown client placeholder');
        
      if (!companyFromPhone) {
        // We already checked for active companies above, but check again to be safe
        if (!activeCompanies || activeCompanies.length === 0) {
          activeCompanies = await getActiveCompanies();
          
          if (!activeCompanies || activeCompanies.length === 0) {
            throw new Error('No active company found');
          }
        }

        // Use the first active company
        clientData = {
          id: `unknown-${fromNumber.replace(/[^0-9]/g, '')}`,
          company_id: activeCompanies[0].id
        };
        console.log(`Using first active company: ${activeCompanies[0].name} (${activeCompanies[0].id})`);
      } else {
        clientData = {
          id: `unknown-${fromNumber.replace(/[^0-9]/g, '')}`,
          company_id: companyFromPhone.id
        };
        console.log(`Using company from Twilio number: ${companyFromPhone.name} (${companyFromPhone.id})`);
      }
      
      console.log('Using client placeholder for unknown number:', clientData);
    }

    // Store incoming message
    console.log('Storing incoming message...');
    
    // Check if this is a real client or a placeholder for an unknown number
    let messageData: any;
    if (clientData.id.startsWith('unknown-')) {
      // For unknown numbers, store directly in the database with null client_id
      console.log('Storing message for unknown number in database...');
      const { data: newMessage, error: messageError } = await supabase
        .from('messages')
        .insert({
          body,
          client_id: null, // Use NULL instead of the unknown-* ID
          company_id: clientData.company_id,
          direction: 'inbound',
          message_id: messageSid,
          status: 'received',
          from_number: fromNumber,
          to_number: parsedBody.To,
          created_at: new Date().toISOString()
        })
        .select('*')  // Get all fields to properly return the message
        .single();

      if (messageError) {
        console.error('Failed to store message for unknown number:', messageError);
        throw new Error(`Failed to store message: ${messageError.message}`);
      }
      
      messageData = newMessage;
      console.log('✅ Successfully stored message in database for unknown number');
    } else {
      // Existing code for known clients
      const { data: newMessage, error: messageError } = await supabase
        .from('messages')
        .insert({
          body: messageBody,
          client_id: clientData.id,
          company_id: clientData.company_id,
          direction: 'inbound',
          message_id: messageSid,
          status: 'received',
          from_number: fromNumber,
          to_number: parsedBody.To,
        })
        .select('id')
        .single();

      if (messageError || !newMessage) {
        console.error('Failed to create message:', messageError);
        throw new Error('Failed to create message');
      }
      messageData = newMessage;
    }
    
    console.log('✅ Processed incoming message:', messageData);

    // Get client preferences
    console.log('Fetching client preferences...');
    let aiAutoResponseEnabled = true; // Default to enabled for unknown clients
    let aiEnabled = true; // Whether AI is enabled for this client
    
    if (!clientData.id.startsWith('unknown-')) {
      const { data: clientPreferences } = await supabase
      .from('clients')
      .select('preferences, ai_enabled')
      .eq('id', clientData.id)
      .single();

      aiAutoResponseEnabled = 
        clientPreferences?.preferences?.aiAutoResponseEnabled !== false;
      
      // Check if AI has been disabled for this client
      aiEnabled = clientPreferences?.ai_enabled !== false;
    }

    console.log('AI auto-response enabled:', aiAutoResponseEnabled);
    console.log('AI enabled for client:', aiEnabled);

    if (!aiAutoResponseEnabled || !aiEnabled) {
      console.log(`AI disabled for client ${clientData.id} - flagging for human attention`);
      
      // Flag for human attention since AI is disabled
      await supabase
        .from('messages')
        .update({
          metadata: {
            needs_human_attention: true,
            flagged_at: new Date().toISOString(),
            ai_disabled: true,
            reason: 'AI disabled for this client'
          },
          status: 'received',
          needs_human: true
        })
        .eq('id', messageData.id);
      
      // Fetch company name for notification
      const { data: companyBasicData } = await supabase
        .from('companies')
        .select('name')
        .eq('id', clientData.company_id)
        .single();
      
      // Send notification for human attention
      await sendHumanAttentionNotification(clientData, companyBasicData?.name || 'Your Company');
      
      return res.status(200).send('<Response></Response>');
    }

    // Get company data
    console.log('Fetching company data...');
    console.log('Company ID to fetch:', clientData.company_id);

    // Use the security definer function to get company data, bypassing RLS
    let company: any;
    const { data: companyFromFunction, error: functionError } = await supabase
      .rpc('find_company_by_id', { company_id_param: clientData.company_id })
      .single();
      
    if (functionError || !companyFromFunction) {
      console.error('Error fetching company with function:', functionError);
      
      // Try to list all companies to see if they exist
      const { data: allCompanies, error: listError } = await supabase
        .from('companies')
        .select('id, name')
        .limit(10);
      
      console.log('Available companies:', allCompanies, 'Error listing:', listError);
      
      throw new Error(`Company not found for ID: ${clientData.company_id}`);
    }
    
    // Set the company variable using the function result
    company = companyFromFunction as any;
    console.log('✅ Found company using security definer function:', { id: company.id, name: company.name });

    // At this point, company is guaranteed to be set
    console.log('✅ Using company for context:', { id: company.id, name: company.name });

    // Get message history based on phone number and company ID
    let messageHistory: { body: string; direction: 'inbound' | 'outbound'; timestamp: string }[] = [];
    console.log('Fetching message history by phone number and company ID...');
    
    // Get messages between the phone number and company, regardless of client
    // Get messages where this number is the sender (to any company number)
    const { data: inboundMessages } = await supabase
      .from('messages')
      .select('body, direction, created_at')
      .eq('company_id', clientData.company_id)
      .eq('from_number', fromNumber)
      .order('created_at', { ascending: false });

    // Get messages where this number is the recipient (from any company number)
    const { data: outboundMessages } = await supabase
      .from('messages')
      .select('body, direction, created_at')
      .eq('company_id', clientData.company_id)
      .eq('to_number', fromNumber)
      .order('created_at', { ascending: false });

    // Combine and sort messages
    const allMessages = [...(inboundMessages || []), ...(outboundMessages || [])];
    const history = allMessages.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    // Debug to check if created_at is present in the messages from database
    console.log('Sample inbound message from DB:', JSON.stringify(inboundMessages?.[0] || {}));
    console.log('Sample outbound message from DB:', JSON.stringify(outboundMessages?.[0] || {}));
    console.log('Sample message after sort:', JSON.stringify(history[0] || {}));

    console.log(`Found ${history.length} messages in history for phone ${fromNumber} (${inboundMessages?.length || 0} inbound, ${outboundMessages?.length || 0} outbound)`);

    messageHistory = history.map(m => ({
      body: m.body || '',
      direction: m.direction as 'inbound' | 'outbound',
      timestamp: m.created_at
    }));
    
    // If no history found, at least include the current message
    if (!messageHistory.length) {
      messageHistory = [{
        body,
        direction: 'inbound',
        timestamp: new Date().toISOString()
      }];
    }
    
    console.log(`Message history count: ${messageHistory.length}`);

    // Create context for AI
    console.log('Creating AI context...');
    const embeddingService = new ServerEmbeddingService();
    console.log('Performing similarity search...');
    const relevantKnowledge = await embeddingService.similaritySearch(body, clientData.company_id);
    console.log('Found relevant matches:', relevantKnowledge?.length);

    const formattedMessageHistory = messageHistory.map(m => ({
      body: m.body || '',
      direction: m.direction as 'inbound' | 'outbound',
      timestamp: m.timestamp
    }));

    // Debug to verify first message has timestamp
    console.log('First message with timestamp:', 
      formattedMessageHistory.length > 0 
        ? JSON.stringify({body: formattedMessageHistory[0].body.substring(0, 30) + '...', timestamp: formattedMessageHistory[0].timestamp}) 
        : 'No messages');
    
    const clientMessages = messageHistory
      .map(m => m.body)
      .filter((msg): msg is string => !!msg)
      .join(' ')
      || '';
    const clientTone = analyzeClientTone(clientMessages);
    console.log('Analyzed client tone:', clientTone);

    // Define clientId properly from clientData
    const clientId = clientData && clientData.id && !clientData.id.startsWith('unknown-') 
      ? clientData.id 
      : null;

    console.log('Client ID for context:', clientId, 'from client data ID:', clientData?.id);

    const context: MessageContext = {
      clientId,  // This will now be properly defined
      clientName: clientData.name || 'Unknown',
      companyId: clientData.company_id,
      companyName: company.name,
      companyPhone: company.phone,
      companyEmail: company.email,
      companyAddress: company.address,
      businessHours: company.business_hours,
      serviceAreas: company.service_areas || [],
      companyKnowledge: {
        about: company.about || '',
        services: company.services || [],
        faqs: company.knowledge?.faqs || [],
        policies: company.knowledge?.policies || '',
        tone: (company.knowledge?.tone || 'professional') as 'professional' | 'friendly' | 'casual',
        customInstructions: company.knowledge?.customInstructions,
        relevantChunks: relevantKnowledge || []
      },
      timeOfDay: new Date().getHours() < 12 ? 'morning' : 
                new Date().getHours() < 17 ? 'afternoon' : 'evening',
      lastMessage: body,
      messageHistory: formattedMessageHistory,
      clientTone,
      fromCity: parsedBody.FromCity || 'Unknown',
      fromCountry: parsedBody.FromCountry || 'Unknown',
      fromNumber: fromNumber,
      toNumber: parsedBody.To, // Add the Twilio number as toNumber
    };

    // Generate AI response with timeout handling
    console.log('Generating AI response...');
    let aiResponse;
    
    // Set a timeout for the entire AI response generation process
    const AI_TIMEOUT = 20000; // 20 seconds - increased for more processing time
    const timeoutPromise = new Promise<null>((_, reject) => {
      setTimeout(() => {
        reject(new Error('AI response generation timed out after ' + AI_TIMEOUT + 'ms'));
      }, AI_TIMEOUT);
    });
    
    try {
      // Race against the timeout
      const responsePromise = generateAIResponseForMessage(
        messageBody,
        fromNumber,
        clientData,
        company,
        formattedMessageHistory,
        parsedBody.To
      );
      
      aiResponse = await Promise.race([responsePromise, timeoutPromise.then(() => null)]);
      
      // Check if the result is null (indicating timeout won)
      if (aiResponse === null) {
        throw new Error('AI response generation timed out after ' + AI_TIMEOUT + 'ms');
      }
      
      console.log('AI response generated:', { 
        responseLength: aiResponse?.response?.length,
        intent: aiResponse?.intent 
      });

      if (!aiResponse || !aiResponse.response || aiResponse.response.trim().length === 0) {
        throw new Error('AI response generation failed - empty or missing response');
      }
    } catch (error) {
      console.error('Error generating AI response:', error);
      
      // Check if error was a timeout
      const isTimeout = error instanceof Error && error.message && error.message.includes('timed out');
      
      if (isTimeout) {
        console.log('⏱️ Timeout occurred but not disabling AI permanently');
        console.log('⚠️ Conversation flagged for human attention due to timeout');
        
        // Flag for human attention without sending a message
        await sendHumanAttentionNotification(clientData, company.name);
        
        // Return early without sending any message to client
        return res.status(200).send('<Response></Response>');
      } else {
        // For non-timeout errors, don't disable AI completely since this could be temporary
        if (clientData && clientData.id && !clientData.id.startsWith('unknown-')) {
          await supabase
            .from('clients')
            .update({
              ai_enabled: false,
              updated_at: new Date().toISOString()
            })
            .eq('id', clientData.id);
          
          console.log('🚫 AI disabled for client due to error');
        }
        
        // Store flag in database to mark this client as needing human attention
        await supabase
          .from('messages')
          .update({
            metadata: {
              needs_human_attention: true,
              error_reason: String(error).substring(0, 255),
              flagged_at: new Date().toISOString(),
              ai_disabled: false, // Only set AI disabled for non-timeout errors
              is_timeout: false
            },
            status: 'error',
            needs_human: true
          })
          .eq('id', messageData.id);
        
        console.log(`⚠️ Conversation flagged for human attention due to ${isTimeout ? 'timeout' : 'AI error'}`);
        
        // Try to send a timeout message to the user if this was a timeout
        if (isTimeout) {
          try {
            // Create Twilio client
            const twilioClient = twilio(
              process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE!,
              process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE!
            );
            
            // Send a timeout message
            const timeoutMessage = "I'm processing your request. A team member will get back to you shortly.";
            const messageOptions = {
              to: fromNumber,
              from: parsedBody.To,
              body: timeoutMessage
            };
            
            const twilioResponse = await twilioClient.messages.create(messageOptions);
            console.log('✅ Timeout notification sent:', twilioResponse.sid);
            
            // Store the outgoing message
            await supabase
              .from('messages')
              .insert({
                body: timeoutMessage,
                client_id: clientData.id && !clientData.id.startsWith('unknown-') ? clientData.id : null,
                company_id: clientData.company_id,
                direction: 'outbound',
                message_id: twilioResponse.sid,
                status: 'sent',
                to_number: fromNumber,
                from_number: parsedBody.To,
                is_ai_response: false,
                needs_human: true,
                metadata: {
                  is_timeout_message: true,
                  needs_human_attention: true
                }
              });
          } catch (twilioError) {
            console.error('Error sending timeout message:', twilioError);
          }
        }
        
        // Send notification for human attention
        await sendHumanAttentionNotification(clientData, company.name);
      }
      
      // Return early without sending any message
      console.log('=== INCOMING MESSAGE WEBHOOK END (ERROR) ===');
      res.setHeader('Content-Type', 'text/xml');
      return res.status(200).send('<Response></Response>');
    }

    if (aiResponse?.response) {
      // Update company tone if changed (only for known clients)
      if (!clientData.id.startsWith('unknown-') && aiResponse.newTone && aiResponse.newTone !== company.knowledge?.tone) {
        console.log('Updating company tone:', aiResponse.newTone);
        await supabase
          .from('companies')
          .update({ 
            knowledge: {
              ...company.knowledge,
              tone: aiResponse.newTone
            }
          })
          .eq('id', clientData.company_id);
      }

      // Handle needs_human intent if AI detected it needs human attention
      if (aiResponse.intent === 'needs_human') {
        console.log('AI indicated this message needs human attention');
        
        try {
          // Update the message metadata to flag for human attention
          await supabase
            .from('messages')
            .update({
              metadata: {
                needs_human_attention: true,
                flagged_at: new Date().toISOString(),
                reason: 'AI requested human assistance'
              }
            })
            .eq('id', messageData.id);
            
          console.log('⚠️ Message flagged for human attention based on AI intent');
          
          // Send notification for human attention
          await sendHumanAttentionNotification(clientData, company.name);
        } catch (flagError) {
          console.error('Failed to flag message for human attention:', flagError);
        }
      }

      // Send the AI response
      console.log('Sending AI response...');
      const twilioClient = twilio(
        process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE!,
        process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE!
      );

      try {
        const messageOptions = {
          to: fromNumber,
          from: parsedBody.To,
          body: aiResponse.response
        };

        const twilioResponse = await twilioClient.messages.create(messageOptions);
        console.log('✅ Twilio message sent:', twilioResponse.sid);
        
        // Check if message needs human attention
        const needsHuman = aiResponse.intent === 'needs_human';
        
        if (needsHuman) {
          console.log('⚠️ Message flagged for human attention based on AI intent');
          
          // Update the original message to flag it needs human attention
          await supabase
            .from('messages')
            .update({
              metadata: { 
                needs_human_attention: true,
                flagged_at: new Date().toISOString(),
                reason: 'AI requested human assistance'
              }
            })
            .eq('id', messageData.id);
          
          // We already sent the notification earlier, no need to send it again
        }
        
        // Store the outgoing message in database for ALL clients
        console.log('Storing outgoing message in database...');
        
        // Let our database trigger handle client association if possible
        const { error: outgoingError } = await supabase
          .from('messages')
          .insert({
            body: aiResponse.response,
            client_id: clientData.id && !clientData.id.startsWith('unknown-') ? clientData.id : null,
            company_id: clientData.company_id,
            direction: 'outbound',
            message_id: twilioResponse.sid,
            status: 'sent',
            to_number: fromNumber,
            from_number: parsedBody.To,
            is_ai_response: true,
            needs_human: aiResponse.intent === 'needs_human',
            metadata: {
              intent: aiResponse.intent || 'auto',
              needs_human_attention: aiResponse.intent === 'needs_human',
              message_type: aiResponse.messageType || 'normal'
            }
          });

        if (outgoingError) {
          console.error('Failed to store outgoing message:', outgoingError);
        }

        // Prepare auto-response - always return empty response since we already sent the message
        let twiml = '<Response></Response>';

        // Return TwiML response
        res.setHeader('Content-Type', 'text/xml');
        return res.status(200).send(twiml);
      } catch (twilioError) {
        console.error('Failed to send Twilio message:', twilioError);
        throw twilioError;
      }
    } else {
      console.log('No AI response generated');
    }

    console.log('=== INCOMING MESSAGE WEBHOOK END ===');
    res.setHeader('Content-Type', 'text/xml');
    res.send('<Response></Response>');
  } catch (error: any) {
    console.error('Webhook Error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'Internal server error' });
  }
}