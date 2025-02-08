import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';

// Add this at the top to bypass Vercel's default protection
export const config = {
  api: {
    bodyParser: true,
    externalResolver: true,
  },
};

const accountSid = process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID;
const authToken = process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN;
const twilioPhone = process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER;

const client = twilio(accountSid, authToken);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Log the full request for debugging
  console.log('Full request:', {
    method: req.method,
    url: req.url,
    headers: req.headers,
    body: req.body,
    env: {
      hasTwilioSid: !!process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID,
      hasTwilioToken: !!process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN,
      hasTwilioPhone: !!process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER
    }
  });

  // Set CORS headers first thing
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Content-Type', 'application/json');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { to, body } = req.body;
  
  // Debug log
  console.log('Received message request:', { to, body, fullBody: req.body });

  if (!to) {
    return res.status(400).json({ error: 'Missing recipient phone number' });
  }

  try {
    const message = await client.messages.create({
      body: body || 'Test message from SMSnPhoneAI',
      to: to,
      from: twilioPhone,
    });

    // Debug log
    console.log('Sent message:', { sid: message.sid, body: message.body });

    return res.status(200).json({ success: true, messageId: message.sid });
  } catch (error) {
    console.error('Twilio error:', error);
    return res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Failed to send message',
      details: error
    });
  }
} 