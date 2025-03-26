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

  // Get the raw body as a string
  let rawBody: string;
  try {
    rawBody = await getRawBody(req, { encoding: 'utf8' });
  } catch (error) {
    console.error('Error reading raw body:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
  
  console.log('Raw body:', rawBody);

  // Parse the raw body into an object with proper typing
  const parsedBody = querystring.parse(rawBody) as unknown as TwilioWebhookBody;
  console.log('Parsed body:', parsedBody);

  // Validate that this is a genuine Twilio request
  const twilioSignature = req.headers['x-twilio-signature'] as string;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  
  // Make sure that this URL exactly matches what's in your Twilio console
  const url = 'https://phone-sms-ai.vercel.app/api/webhook/incoming-message';

  // Convert parsedBody to a plain object (satisfies TS and ensures no prototype issues)
  const params = { ...parsedBody };

  const isValid = twilio.validateRequest(
    authToken!,
    twilioSignature,
    url,
    params
  );

  if (!isValid) {
    console.error('Invalid Twilio signature');
    return res.status(401).json({ error: 'Invalid signature' });
  }

  try {
    const { From: from, Body: body, MessageSid: messageId } = parsedBody;
    
    if (!from || !body || !messageId) {
      throw new Error('Missing required fields from Twilio webhook');
    }

    // Check for duplicate first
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
      // Create new client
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

    // Create message in database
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

    // Get client preferences with a dedicated query focused just on preferences
    const { data: clientPreferences, error: prefError } = await supabase
      .from('clients')
      .select('preferences')
      .eq('id', clientData.id)
      .single();

    // Log the preferences for debugging
    console.log('Client preferences:', clientPreferences);

    // Check if AI auto-response is explicitly disabled
    // Default to enabled (true) if not set
    const aiAutoResponseEnabled = 
      clientPreferences?.preferences?.aiAutoResponseEnabled !== false;

    // If AI auto-response is disabled, skip AI generation
    if (!aiAutoResponseEnabled) {
      console.log(`AI auto-response disabled for client ${clientData.id}, skipping AI generation`);
      
      // Send acknowledgment and return
      res.setHeader('Content-Type', 'text/xml');
      res.send('<Response></Response>');
      return;
    }

    // Continue with AI response generation
    // Get company data with knowledge and address
    const { data: company, error: companyError } = await supabase
      .from('companies')
      .select('*')
      .eq('id', clientData.company_id)
      .single();

    // Debug logs
    console.log('Company ID:', clientData.company_id);
    console.log('Company Query Error:', companyError);
    console.log('Company Data:', company);

    if (!company) {
      throw new Error(`Company not found for ID: ${clientData.company_id}`);
    }

    // Create embedding service
    const embeddingService = new EmbeddingService();
    const relevantKnowledge = await embeddingService.similaritySearch(body, clientData.company_id);

    // Get last 10 messages for context
    const { data: messageHistory } = await supabase
      .from('messages')
      .select('body, direction, created_at')
      .eq('client_id', clientData.id)
      .order('created_at', { ascending: false })
      .limit(10);

    // Map the data to match the expected MessageContext type
    const formattedMessageHistory = messageHistory?.map(m => ({
      body: m.body || '',
      direction: m.direction as 'inbound' | 'outbound',
      timestamp: new Date(m.created_at)
    })) || [];

    // Analyze client's tone from their messages
    const clientMessages = messageHistory
      ?.map(m => m.body)
      .filter((msg): msg is string => !!msg)
      .join(' ') || '';

    const clientTone = analyzeClientTone(clientMessages);

    // Create context with company info based on the actual CompanyKnowledge type
    const context: MessageContext = {
      clientId: clientData.id,
      clientName: clientData.name || 'Unknown',
      companyId: clientData.company_id,
      
      // Add company basic info at the top level of context
      companyName: company.name,
      companyPhone: company.phone,
      companyEmail: company.email,
      companyAddress: company.address,
      businessHours: company.business_hours,
      serviceAreas: company.service_areas || [],
      
      // CompanyKnowledge matching the defined interface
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

    // Check if this might be a scheduling request using common keywords
    if (body.toLowerCase().includes('schedule') || 
        body.toLowerCase().includes('appointment') || 
        body.toLowerCase().includes('meeting') ||
        body.toLowerCase().includes('book')) {
        
      // First check if this is a scheduling request using pattern matching
      const dayMatch = body.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i);
      const timeMatch = body.match(/(\d{1,2})(:\d{2})?\s*(am|pm)/i);
      
      if (dayMatch && timeMatch) {
        console.log('Direct scheduling pattern detected, attempting to store appointment');
        const result = await storeAppointment(clientData.id, clientData.company_id, body);
        
        if (result.error) {
          // If there's an error, let the AI handle the response
          const aiService = new CloudAIService();
          const errorContext = {
            ...context,
            schedulingError: result.error,
            requestedService: result.requestedService
          };
          const aiResult = await aiService.generateResponse(body, errorContext);
          
          if (aiResult) {
            const twilioClient = twilio(
              process.env.TWILIO_ACCOUNT_SID,
              process.env.TWILIO_AUTH_TOKEN
            );

            await twilioClient.messages.create({
              body: aiResult.response,
              from: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
              to: from
            });
          }
        } else if (result.shouldSendConfirmation) {
          // Format the confirmation details
          const dayFormatted = dayMatch[0].charAt(0).toUpperCase() + dayMatch[0].slice(1).toLowerCase();
          const timeFormatted = `${timeMatch[1]}${timeMatch[2] || ''} ${timeMatch[3].toUpperCase()}`;
          
          // Create a simple confirmation message
          const confirmationMessage = `Perfect! I've booked your ${result.service} appointment for ${dayFormatted} at ${timeFormatted}. We look forward to seeing you then!`;
          
          // Store and send the confirmation message
          const { data: messageData } = await supabase
            .from('messages')
            .insert({
              body: confirmationMessage,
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
          
          const twilioClient = twilio(
            process.env.TWILIO_ACCOUNT_SID,
            process.env.TWILIO_AUTH_TOKEN
          );

          const twilioResponse = await twilioClient.messages.create({
            body: confirmationMessage,
            from: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
            to: from,
            statusCallback: 'https://phone-sms-ai.vercel.app/api/webhook/message-status'
          });

          console.log(`⚡ Twilio message sent: ${twilioResponse.sid}`);
          console.log('Response body:', confirmationMessage);
          
          if (messageData?.id) {
            await supabase
              .from('messages')
              .update({ 
                status: 'sent',
                message_id: twilioResponse.sid 
              })
              .eq('id', messageData.id);
          }
        }

        // Send acknowledgment and return early since we've handled the response
        res.setHeader('Content-Type', 'text/xml');
        res.send('<Response></Response>');
        return;
      }
      
      // Continue with AI scheduling detection and response generation
      try {
        console.log('=== SCHEDULING DETECTION ===');
        
        const scheduleCheckResponse = await fetch(
          "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2",
          {
            headers: { 
              "Authorization": `Bearer ${process.env.EXPO_PUBLIC_HUGGINGFACE_API_KEY}`,
              "Content-Type": "application/json"
            },
            method: "POST",
            body: JSON.stringify({
              inputs: `<system>Determine if this message is requesting to schedule a meeting or appointment. Answer ONLY with "yes" or "no".\nMessage: ${body}</system>\n<assistant>`,
              parameters: {
                max_new_tokens: 5,
                temperature: 0.1,
                return_full_text: false,
                stop: ["</assistant>"]
              }
            })
          }
        );

        const result = await scheduleCheckResponse.json();
        const answer = result[0]?.generated_text
          .split('<assistant>').pop()
          ?.split('</assistant>')[0]
          ?.trim().toLowerCase();
          
        console.log("Scheduling detection result:", answer);
        
        const isScheduling = answer === 'yes';
        
        if (isScheduling && !dayMatch && !timeMatch) {
          // Only call storeAppointment here if we didn't already detect day/time pattern
          console.log('AI scheduling detection confirmed, but no day/time pattern found');
          await storeAppointment(clientData.id, clientData.company_id, body);
        }
      } catch (error) {
        console.error("Error during scheduling detection:", error);
        // Continue with normal AI flow if scheduling detection fails
      }
    }

    // Create AI service and generate response
    const aiService = new CloudAIService();
    const aiResult = await aiService.generateResponse(body, context);

    if (aiResult) {
      // Store and send AI response
      await supabase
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
        });

      // Send via Twilio
      const twilioClient = twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      );

      // Update tone if it changed
      if (aiResult.newTone) {
        await supabase
          .from('companies')
          .update({ 
            knowledge: {
              ...company,
              tone: aiResult.newTone
            }
          })
          .eq('id', context.companyId);
      }

      // Add a delay before sending to prevent rapid messaging issues
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Send the response
      const twilioResponse = await twilioClient.messages.create({
        body: aiResult.response,
        from: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
        to: from
      });

      console.log(`Twilio message sent: ${twilioResponse.body}, ${twilioResponse.sid}`);

      // Update message status after successful send
      await supabase
        .from('messages')
        .update({ status: 'sent' })
        .eq('id', newMessage.id);

    }

    // Send acknowledgment
    res.setHeader('Content-Type', 'text/xml');
    res.send('<Response></Response>');
  } catch (error: any) { // Type the error as 'any' to allow accessing message property
    console.error('Webhook Error:', error);
    res.status(500).json({ error: error.message || 'Unknown error occurred' });
  }
}