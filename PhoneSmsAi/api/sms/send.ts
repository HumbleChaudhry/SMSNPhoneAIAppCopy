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
    return res.status(200).json({ status: 'ok' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ 
      success: false, 
      error: 'Method not allowed',
      method: req.method 
    });
  }

  if (!req.body?.to) {
    return res.status(400).json({ 
      success: false, 
      error: 'Missing recipient phone number',
      body: req.body 
    });
  }

  try {
    const message = await client.messages.create({
      body: '🚀 SMSnPhoneAI: Your SMS integration is working perfectly! Welcome aboard.',
      to: req.body.to,
      from: twilioPhone,
    });

    return res.status(200).json({ success: true, messageId: message.sid });
  } catch (error) {
    console.error('Twilio error:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to send message',
      details: error
    });
  }
} 