import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import getRawBody from 'raw-body';
import querystring from 'querystring';
import { supabase } from '../../lib/supabase-server';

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
  // If it's a 10-digit number, add +1
  if (digits.length === 10) {
    return `+1${digits}`;
  }
  // If it already has country code (11 digits starting with 1)
  if (digits.length === 11 && digits.startsWith('1')) {
    return `+${digits}`;
  }
  return phone; // Return original if doesn't match patterns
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
    // Destructure with type safety
    const { From, Body, MessageSid } = parsedBody;
    
    if (!From || !Body || !MessageSid) {
      throw new Error('Missing required fields from Twilio webhook');
    }

    console.log('Received message:', {
      from: From,
      body: Body,
      messageId: MessageSid,
    });

    // First, find or create the client - but check by phone number
    let { data: client, error: clientError } = await supabase
      .from('clients')
      .select('id, name, company_id, phone')
      .eq('phone', normalizePhoneNumber(From))
      .single();

    if (clientError && clientError.code !== 'PGRST116') {
      console.error('Error looking up client:', clientError);
      throw clientError;
    }

    // If no client exists, create one with default values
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

      // Create new client with proper type
      const newClient: NewClient = {
        id: From,  // Using phone as ID
        phone: From,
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
        .select('id, name, company_id, phone')
        .single();

      if (createError) {
        console.error('Error creating client:', createError);
        throw createError;
      }
      client = createdClient;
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

    // Send a TwiML response
    res.setHeader('Content-Type', 'text/xml');
    res.send(`
      <Response>
        <Message>Message received, thank you!</Message>
      </Response>
    `);
  } catch (error) {
    console.error('Webhook Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}