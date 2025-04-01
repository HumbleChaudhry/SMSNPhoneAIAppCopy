import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import getRawBody from 'raw-body';
import querystring from 'querystring';
import { supabase } from '../../lib/supabase-api';
import { MessageContext } from '../../src/services/ai/messageTypes';
import { EmbeddingService } from '../../src/services/embeddings';
import AISchedulingService from '../../src/services/AISchedulingService';
import { createClient } from '@supabase/supabase-js';
import { CloudAIService } from '../../api/ai/cloudAI';
import { getTimezoneForLocation, convertToUTC } from '../../src/utils/countries';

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
  const { data: companyData } = await supabase
    .from('companies')
    .select('city, country')
    .eq('id', companyId)
    .single();

  if (!companyData?.city) {
    console.error('Company city not set, timezone handling may be incorrect');
  }

  const timezone = getTimezoneForLocation(companyData?.city || '', companyData?.country || 'US');
  console.log(`Using timezone: ${timezone} for company in ${companyData?.city}, ${companyData?.country}`);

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
  const formattedDate = convertToUTC(localDate, timezone).toISOString();
  
  console.log(`Calculated appointment date: ${formattedDate} (local time: ${localDate.toLocaleString()} ${timezone})`);
  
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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  console.log('=== INCOMING MESSAGE WEBHOOK ===');

  try {
    // Get and parse the raw body
    const rawBody = await getRawBody(req, { encoding: 'utf8' });
    console.log('Raw body:', rawBody);
    
    const parsedBody = querystring.parse(rawBody) as unknown as TwilioWebhookBody;
    console.log('Parsed body:', parsedBody);

    // Validate Twilio request
    const twilioSignature = req.headers['x-twilio-signature'] as string;
    const url = 'https://phone-sms-ai.vercel.app/api/webhook/incoming-message';
    const isValid = twilio.validateRequest(
      process.env.TWILIO_AUTH_TOKEN!,
      twilioSignature,
      url,
      { ...parsedBody }
    );

    if (!isValid) {
      console.error('Invalid Twilio signature');
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const { From: from, Body: body, MessageSid: messageId } = parsedBody;
    
    if (!from || !body || !messageId) {
      throw new Error('Missing required fields from Twilio webhook');
    }

    // Check for duplicate message
    const { data: existingMessage } = await supabase
      .from('messages')
      .select('id')
      .eq('message_id', messageId)
      .single();

    if (existingMessage) {
      console.log('Duplicate message received, skipping');
      return res.status(200).send('<Response></Response>');
    }

    // Get or create client
    let clientData: ClientData;
    const { data: existingClient } = await supabase
      .from('clients')
      .select('id, name, company_id')
      .eq('phone', from)
      .single();

    if (existingClient) {
      clientData = existingClient;
    } else {
      const { data: company } = await supabase
        .from('companies')
        .select('id')
        .eq('status', 'active')
        .limit(1)
        .single();

      if (!company) {
        throw new Error('No active company found');
      }

      const { data: newClient, error: createError } = await supabase
        .from('clients')
        .insert({
          phone: from,
          company_id: company.id,
          status: 'active',
          name: 'New Client',
        })
        .select('id, name, company_id')
        .single();

      if (createError || !newClient) {
        throw new Error('Failed to create client');
      }

      clientData = newClient;
    }

    // Store incoming message
    const { data: newMessage, error: messageError } = await supabase
      .from('messages')
      .insert({
        body,
        client_id: clientData.id,
        company_id: clientData.company_id,
        direction: 'inbound',
        message_id: messageId,
        status: 'received',
        from_number: from,
      })
      .select('id')
      .single();

    if (messageError || !newMessage) {
      throw new Error('Failed to create message');
    }

    // Get client preferences
    const { data: clientPreferences } = await supabase
      .from('clients')
      .select('preferences')
      .eq('id', clientData.id)
      .single();

    const aiAutoResponseEnabled = 
      clientPreferences?.preferences?.aiAutoResponseEnabled !== false;

    if (!aiAutoResponseEnabled) {
      console.log(`AI auto-response disabled for client ${clientData.id}`);
      return res.status(200).send('<Response></Response>');
    }

    // Get company data
    const { data: company } = await supabase
      .from('companies')
      .select('*')
      .eq('id', clientData.company_id)
      .single();

    if (!company) {
      throw new Error(`Company not found for ID: ${clientData.company_id}`);
    }

    // Get message history
    const { data: messageHistory } = await supabase
      .from('messages')
      .select('body, direction, created_at')
      .eq('client_id', clientData.id)
      .order('created_at', { ascending: false })
      .limit(10);

    // Create context for AI
    const embeddingService = new EmbeddingService();
    const relevantKnowledge = await embeddingService.similaritySearch(body, clientData.company_id);

    const formattedMessageHistory = messageHistory?.map(m => ({
      body: m.body || '',
      direction: m.direction as 'inbound' | 'outbound',
      timestamp: new Date(m.created_at)
    })) || [];

    const clientMessages = messageHistory
      ?.map(m => m.body)
      .filter((msg): msg is string => !!msg)
      .join(' ') || '';
    const clientTone = analyzeClientTone(clientMessages);

    const context: MessageContext = {
      clientId: clientData.id,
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
      clientTone
    };

    // Generate AI response
    const aiService = new CloudAIService();
    const aiResult = await aiService.generateResponse(body, context);

    if (aiResult) {
      // Store AI response
      const { data: responseMessage } = await supabase
        .from('messages')
        .insert({
          body: aiResult.response,
          from_number: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
          to_number: from,
          direction: 'outbound',
          status: 'pending',
          client_id: clientData.id,
          company_id: clientData.company_id,
          is_ai_response: true
        })
        .select('id')
        .single();

      // Update company tone if changed
      if (aiResult.newTone && aiResult.newTone !== company.knowledge?.tone) {
        await supabase
          .from('companies')
          .update({ 
            knowledge: {
              ...company.knowledge,
              tone: aiResult.newTone
            }
          })
          .eq('id', clientData.company_id);
      }

      // Send response via Twilio
      const twilioClient = twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      );

      // Add small delay to prevent rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));

      const twilioResponse = await twilioClient.messages.create({
        body: aiResult.response,
        from: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
        to: from,
        statusCallback: 'https://phone-sms-ai.vercel.app/api/webhook/message-status'
      });

      // Update message status
      if (responseMessage?.id) {
        await supabase
          .from('messages')
          .update({ 
            status: 'sent',
            message_id: twilioResponse.sid 
          })
          .eq('id', responseMessage.id);
      }
    }

    res.setHeader('Content-Type', 'text/xml');
    res.send('<Response></Response>');
  } catch (error: any) {
    console.error('Webhook Error:', error);
    res.status(500).json({ error: error.message || 'Unknown error occurred' });
  }
}