import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import getRawBody from 'raw-body';
import querystring from 'querystring';
import { supabase } from '../../lib/supabase-server';
import { CloudAIService } from '../ai/cloudAI';
import { MessageContext } from '../../src/services/ai/messageTypes';

// Disable Vercel's automatic body parsing
export const config = {
  api: {
    bodyParser: false,
  },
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
    const { From, Body, MessageSid } = parsedBody;
    
    if (!From || !Body || !MessageSid) {
      throw new Error('Missing required fields from Twilio webhook');
    }

    console.log('Received message:', {
      from: From,
      body: Body,
      messageId: MessageSid,
    });

    // Update the client lookup section
    const normalizedPhone = normalizePhoneNumber(From);

    // First try to find any existing client with this number
    let { data: client, error: clientError } = await supabase
      .from('clients')
      .select('*')
      .eq('normalized_phone', normalizedPhone)
      .single();

    if (!client) {
      // If no client exists, check for any "Unknown" client with matching messages
      const { data: messages } = await supabase
        .from('messages')
        .select('client_id')
        .eq('from_number', normalizedPhone)
        .single();

      if (messages) {
        // Get the unknown client
        const { data: unknownClient } = await supabase
          .from('clients')
          .select('*')
          .eq('id', messages.client_id)
          .single();

        if (unknownClient && unknownClient.name.startsWith('Unknown')) {
          client = unknownClient;
        }
      }

      // If still no client, create a new one
      if (!client) {
        // Get default company
        const { data: company } = await supabase
          .from('companies')
          .select('id')
          .limit(1)
          .single();

        if (!company) {
          console.error('No company found in database');
          throw new Error('No company found');
        }

        // Create new client with normalized phone
        const newClient: NewClient = {
          id: normalizePhoneNumber(From), // Use normalized phone as ID
          phone: From,
          normalized_phone: normalizePhoneNumber(From),
          name: `Unknown (${From})`,
          status: 'unverified',
          company_id: company.id,
          chat_theme: {
            headerBackground: '#007AFF',
            bubbleOutgoing: '#007AFF',
            bubbleIncoming: '#E9E9EB',
            textOutgoing: '#FFFFFF',
            textIncoming: '#000000',
            background: '#FFFFFF'
          }
        };

        const { data: createdClient, error: createError } = await supabase
          .from('clients')
          .insert(newClient)
          .select('id, name, company_id, phone, normalized_phone')
          .single();

        if (createError) {
          console.error('Error creating client:', createError);
          throw createError;
        }
        client = createdClient;
      }
    }

    // Now store the message with proper client_id and company_id
    const { data: message, error: messageError } = await supabase
      .from('messages')
      .insert({
        body: Body,
        from_number: From,
        to_number: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
        message_id: MessageSid,
        direction: 'inbound',
        status: 'delivered',
        client_id: client.id,
        company_id: client.company_id,
        created_at: new Date().toISOString(),
        twilio_sid: MessageSid,
        twilio_status: parsedBody.SmsStatus,
      })
      .select()
      .single();

    if (messageError) {
      console.error('Error storing message:', messageError);
      // Don't throw, continue to send response
    }

    // After storing the message, process with AI
    const aiService = new CloudAIService();

    // Get company knowledge and info
    const { data: company } = await supabase
      .from('companies')
      .select(`
        *,
        knowledge,
        business_hours,
        service_areas
      `)
      .eq('id', client.company_id)
      .single();

    // Create context with all company information
    const context: MessageContext = {
      clientId: client.id,
      clientName: client.name,
      companyId: client.company_id,
      companyKnowledge: {
        ...company.knowledge,
        about: `${company.knowledge?.about || ''}\nBusiness Hours: ${company.business_hours || 'Not specified'}\nService Areas: ${company.service_areas?.join(', ') || 'Not specified'}`,
      },
      timeOfDay: new Date().getHours() < 12 ? 'morning' : 
                new Date().getHours() < 17 ? 'afternoon' : 'evening',
      lastMessage: Body
    };

    // Analyze if AI can handle it
    const analysis = await aiService.analyzeIntent(Body, context);

    if (!analysis.needsHuman) {
      // AI can handle it - generate and send response
      const response = await aiService.generateResponse(Body, context);
      
      // Store and send AI response
      await supabase
        .from('messages')
        .insert({
          body: response,
          from_number: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
          to_number: From,
          direction: 'outbound',
          status: 'pending',
          client_id: client.id,
          company_id: client.company_id,
          is_ai_response: true
        });

      // Send response via Twilio
      const twilioClient = twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      );

      await twilioClient.messages.create({
        body: response,
        from: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
        to: From
      });
    } else {
      // Mark message as needing human attention
      await supabase
        .from('messages')
        .update({ needs_human: true })
        .eq('id', message.id);
    }

    // Send acknowledgment response
    res.setHeader('Content-Type', 'text/xml');
    res.send('<Response></Response>');
  } catch (error) {
    console.error('Webhook Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}