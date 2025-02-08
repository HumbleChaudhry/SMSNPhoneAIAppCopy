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
  
  // Detailed request logging
  console.log('Received request:', {
    method: req.method,
    headers: req.headers,
    body: req.body,
    parsedBody: { to, body }
  });

  if (!to) {
    return res.status(400).json({ error: 'Missing recipient phone number' });
  }

  try {
    // Log the message we're about to send
    console.log('Creating Twilio message with:', {
      to,
      body,
      from: twilioPhone
    });

    const message = await client.messages.create({
      body: body, // Remove the fallback to ensure we're using the provided message
      to: to,
      from: twilioPhone,
    });

    console.log('Twilio response:', message);

    return res.status(200).json({ 
      success: true, 
      messageId: message.sid,
      sentBody: message.body // Include the sent message in response
    });
  } catch (error) {
    console.error('Twilio error:', error);
    return res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Failed to send message',
      details: error
    });
  }
} 