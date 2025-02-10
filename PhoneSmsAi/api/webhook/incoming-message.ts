import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  console.log('=== INCOMING MESSAGE WEBHOOK ===');
  console.log('Body:', req.body);
  
  // Validate that this is a genuine Twilio request
  const twilioSignature = req.headers['x-twilio-signature'];
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const url = process.env.VERCEL_URL 
    ? `https://${process.env.VERCEL_URL}/api/webhook/incoming-message`
    : 'https://phone-sms-ai.vercel.app/api/webhook/incoming-message';

  const isValid = twilio.validateRequest(
    authToken!,
    twilioSignature as string,
    url,
    req.body
  );

  if (!isValid) {
    console.error('Invalid Twilio signature');
    return res.status(401).json({ error: 'Invalid signature' });
  }

  try {
    // Handle the incoming message
    const { From, Body, MessageSid } = req.body;

    console.log('Received message:', {
      from: From,
      body: Body,
      messageId: MessageSid
    });

    // Send TwiML response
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