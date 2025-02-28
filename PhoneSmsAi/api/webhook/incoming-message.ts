import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import getRawBody from 'raw-body';
import querystring from 'querystring';
import { supabase } from '../../lib/supabase-api';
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
    const { From: from, Body: body, MessageSid: messageId } = parsedBody;
    
    if (!from || !body || !messageId) {
      throw new Error('Missing required fields from Twilio webhook');
    }

    console.log('Received message:', { from, body, messageId });

    // At the start of the handler, check for duplicate message
    const { data: existingMessage } = await supabase
      .from('messages')
      .select('id')
      .eq('message_id', messageId)
      .single();

    if (existingMessage) {
      console.log('Duplicate message received, skipping');
      return res.status(200).send('<Response></Response>');
    }

    // First find the client by phone number
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .select('id, company_id')
      .eq('phone', from)
      .single();

    if (clientError) {
      console.error('Error finding client:', clientError);
      // If client doesn't exist, create a new one
      // First find a company to assign this to (maybe default or round-robin)
      const { data: company } = await supabase
        .from('companies')
        .select('id')
        .eq('status', 'active')
        .limit(1)
        .single();

      if (!company) {
        throw new Error('No active company found to handle this message');
      }

      // Create new client
      const { data: newClient, error: createError } = await supabase
        .from('clients')
        .insert({
          phone: from,
          company_id: company.id,
          status: 'active',
          name: 'New Client', // Default name
        })
        .select()
        .single();

      if (createError) {
        console.error('Error creating client:', createError);
        throw createError;
      }

      // Use the new client
      const { data: message, error: messageError } = await supabase
        .from('messages')
        .insert({
          body,
          client_id: newClient.id,
          company_id: company.id,
          direction: 'inbound',
          message_id: messageId,
          status: 'received',
          from_number: from,
        });

      if (messageError) throw messageError;
    } else {
      // Client exists, just create the message
      const { error: messageError } = await supabase
        .from('messages')
        .insert({
          body,
          client_id: client.id,
          company_id: client.company_id,
          direction: 'inbound',
          message_id: messageId,
          status: 'received',
          from_number: from,
        });

      if (messageError) throw messageError;
    }

    // After finding/creating client, check if client exists
    if (!client) {
      throw new Error('Client not found and could not be created');
    }

    // Get company knowledge and info with null checks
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

    if (!company) {
      throw new Error('Company not found');
    }

    // Create context with safe access
    const context: MessageContext = {
      clientId: client.id,
      clientName: client.name || 'Unknown',
      companyId: client.company_id,
      companyKnowledge: {
        ...company.knowledge,
        about: `${company.knowledge?.about || ''}\nBusiness Hours: ${
          company.business_hours || 'Not specified'
        }\nService Areas: ${
          Array.isArray(company.service_areas) 
            ? company.service_areas.join(', ') 
            : 'Not specified'
        }`,
      },
      timeOfDay: new Date().getHours() < 12 ? 'morning' : 
                 new Date().getHours() < 17 ? 'afternoon' : 'evening',
      lastMessage: body
    };

    // Analyze if AI can handle it
    const aiService = new CloudAIService();
    const analysis = await aiService.analyzeIntent(body, context);

    if (!analysis.needsHuman) {
      // AI can handle it - generate and send response
      const response = await aiService.generateResponse(body, context);
      
      // Store and send AI response
      await supabase
        .from('messages')
        .insert({
          body: response,
          from_number: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
          to_number: from,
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
        to: from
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
    res.status(500).json({ error: error.message });
  }
}