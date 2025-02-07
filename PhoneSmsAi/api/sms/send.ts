import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';

const accountSid = process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID;
const authToken = process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN;
const twilioPhone = process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER;

const client = twilio(accountSid, authToken);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Handle preflight request
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  if (!req.body.to) {
    return res.status(400).json({ success: false, error: 'Missing recipient phone number' });
  }

  try {
    const message = await client.messages.create({
      body: 'Test message from SMSnPhoneAI',
      to: req.body.to,
      from: twilioPhone,
    });

    return res.status(200).json({ success: true, messageId: message.sid });
  } catch (error) {
    console.error('Error sending SMS:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to send message' 
    });
  }
} 