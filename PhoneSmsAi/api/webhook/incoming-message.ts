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
      process.env.TWILIO_AUTH_TOKEN!,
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
    console.log('Extracted message details:', { from, messageId, bodyLength: body?.length });
    
    if (!from || !body || !messageId) {
      throw new Error('Missing required fields from Twilio webhook');
    }

    // Check for duplicate message
    console.log('Checking for duplicate message:', messageId);
    const { data: existingMessage } = await supabase
      .from('messages')
      .select('id')
      .eq('message_id', messageId)
      .single();

    if (existingMessage) {
      console.log('Duplicate message received, skipping:', messageId);
      return res.status(200).send('<Response></Response>');
    }
    console.log('✅ No duplicate message found');

    // Get or create client
    console.log('Looking up client by phone:', from);
    let clientData: ClientData;
    const { data: existingClient } = await supabase
      .from('clients')
      .select('id, name, company_id')
      .eq('phone', from)
      .single();

    if (existingClient) {
      console.log('Found existing client:', existingClient);
      clientData = existingClient;
    } else {
      console.log('Creating new client...');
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
        console.error('Failed to create client:', createError);
        throw new Error('Failed to create client');
      }

      console.log('✅ Created new client:', newClient);
      clientData = newClient;
    }

    // Store incoming message
    console.log('Storing incoming message...');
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
      console.error('Failed to create message:', messageError);
      throw new Error('Failed to create message');
    }
    console.log('✅ Stored incoming message:', newMessage);

    // Get client preferences
    console.log('Fetching client preferences...');
    const { data: clientPreferences } = await supabase
      .from('clients')
      .select('preferences')
      .eq('id', clientData.id)
      .single();

    const aiAutoResponseEnabled = 
      clientPreferences?.preferences?.aiAutoResponseEnabled !== false;
    console.log('AI auto-response enabled:', aiAutoResponseEnabled);

    if (!aiAutoResponseEnabled) {
      console.log(`AI auto-response disabled for client ${clientData.id}`);
      return res.status(200).send('<Response></Response>');
    }

    // Get company data
    console.log('Fetching company data...');
    const { data: company } = await supabase
      .from('companies')
      .select('*')
      .eq('id', clientData.company_id)
      .single();

    if (!company) {
      console.error('Company not found:', clientData.company_id);
      throw new Error(`Company not found for ID: ${clientData.company_id}`);
    }
    console.log('✅ Found company:', { id: company.id, name: company.name });

    // Get message history
    console.log('Fetching message history...');
    const { data: messageHistory } = await supabase
      .from('messages')
      .select('body, direction, created_at')
      .eq('client_id', clientData.id)
      .order('created_at', { ascending: false })
      .limit(10);

    console.log('Message history count:', messageHistory?.length);

    // Create context for AI
    console.log('Creating AI context...');
    const embeddingService = new EmbeddingService();
    console.log('Performing similarity search...');
    const relevantKnowledge = await embeddingService.similaritySearch(body, clientData.company_id);
    console.log('Found relevant matches:', relevantKnowledge?.length);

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
    console.log('Analyzed client tone:', clientTone);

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
    console.log('Generating AI response...');
    const aiService = new CloudAIService();
    const aiResult = await aiService.generateResponse(body, context);
    console.log('AI response generated:', {
      hasResponse: !!aiResult?.response,
      responseLength: aiResult?.response?.length,
      intent: aiResult?.intent,
      messageType: aiResult?.messageType,
      newTone: aiResult?.newTone
    });

    if (aiResult?.response) {
      // Store AI response
      console.log('Storing AI response...');
      const { data: responseMessage, error: storeError } = await supabase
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

      if (storeError) {
        console.error('Error storing AI response:', storeError);
        throw new Error('Failed to store AI response');
      }
      console.log('✅ Stored AI response:', responseMessage);

      // Update company tone if changed
      if (aiResult.newTone && aiResult.newTone !== company.knowledge?.tone) {
        console.log('Updating company tone:', aiResult.newTone);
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
      console.log('Sending response via Twilio...');
      const twilioClient = twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      );

      // Log Twilio configuration
      console.log('Twilio configuration:', {
        hasAccountSid: !!process.env.TWILIO_ACCOUNT_SID,
        hasAuthToken: !!process.env.TWILIO_AUTH_TOKEN,
        fromNumber: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
        messageLength: aiResult.response.length
      });

      // Add small delay to prevent rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));

      try {
        console.log('Creating Twilio message...');
        const twilioResponse = await twilioClient.messages.create({
          body: aiResult.response,
          from: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
          to: from,
          statusCallback: 'https://phone-sms-ai.vercel.app/api/webhook/message-status'
        });
        console.log('✅ Twilio message sent:', {
          sid: twilioResponse.sid,
          status: twilioResponse.status,
          direction: twilioResponse.direction,
          errorCode: twilioResponse.errorCode,
          errorMessage: twilioResponse.errorMessage
        });

        // Update message status
        if (responseMessage?.id) {
          console.log('Updating message status...');
          await supabase
            .from('messages')
            .update({ 
              status: 'sent',
              message_id: twilioResponse.sid 
            })
            .eq('id', responseMessage.id);
          console.log('✅ Message status updated');
        }
      } catch (twilioError: any) {
        console.error('Twilio send error:', {
          message: twilioError.message,
          code: twilioError.code,
          status: twilioError.status,
          moreInfo: twilioError.moreInfo,
          details: twilioError.details
        });
        
        // Update message status to failed
        if (responseMessage?.id) {
          console.log('Updating message status to failed...');
          await supabase
            .from('messages')
            .update({ 
              status: 'failed',
              error: `${twilioError.code}: ${twilioError.message}` 
            })
            .eq('id', responseMessage.id);
          console.log('✅ Message status updated to failed');
        }
        
        // Still throw the error to be caught by the outer try-catch
        throw new Error(`Failed to send Twilio message: ${twilioError.message}`);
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
    res.status(500).json({ error: error.message || 'Unknown error occurred' });
  }
}