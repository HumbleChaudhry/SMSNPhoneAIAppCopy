import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import getRawBody from 'raw-body';
import querystring from 'querystring';
import { supabase } from '../../lib/supabase';

// Disable Vercel's automatic body parsing
export const config = {
  api: {
    bodyParser: false,
  },
};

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

  // Parse the raw body into an object
  const parsedBody = querystring.parse(rawBody);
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
    // Now use the parsed body for your logic
    const { From, Body, MessageSid } = parsedBody;
    console.log('Received message:', {
      from: From,
      body: Body,
      messageId: MessageSid,
    });

    // Add just this block to store the message
    const { error: messageError } = await supabase
      .from('messages')
      .insert({
        content: Body,
        from: From,
        to: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
        message_id: MessageSid,
        direction: 'inbound',
        status: 'delivered',
        client_id: From, // Using phone number as client_id for now
        created_at: new Date().toISOString(),
      });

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