import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';

// Use regular environment variables for server-side code
const debugTwilio = {
  sid: process.env.TWILIO_ACCOUNT_SID,
  token: process.env.TWILIO_AUTH_TOKEN,
  phone: process.env.TWILIO_PHONE_NUMBER
};

console.log('Twilio Config:', {
  sid: debugTwilio.sid?.substring(0, 8),
  hasToken: !!debugTwilio.token,
  phone: debugTwilio.phone,
  env: process.env.NODE_ENV
});

// Create NEW client for each request to avoid stale config
export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Create fresh client
  const client = twilio(debugTwilio.sid, debugTwilio.token);

  console.log('=== START REQUEST ===');
  console.log('Raw request body:', req.body);
  console.log('Headers:', req.headers);
  
  const { to, body } = req.body;

  console.log('Parsed request:', { to, body });
  
  // Log the exact Twilio client config (redacted)
  console.log('Twilio Client:', {
    sid: debugTwilio.sid?.substring(0, 8) + '...',
    hasToken: !!debugTwilio.token,
    fromPhone: debugTwilio.phone
  });

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (!to || !body) {
    return res.status(400).json({ 
      error: 'Missing required fields',
      received: req.body 
    });
  }

  try {
    // Log pre-message creation
    console.log('About to create message with:', {
      to,
      body,
      from: debugTwilio.phone
    });

    const message = await client.messages.create({
      body,
      to,
      from: debugTwilio.phone
    });

    // Log the FULL message response
    console.log('FULL Twilio Response:', JSON.stringify(message, null, 2));
    
    console.log('=== END REQUEST ===');

    return res.status(200).json({
      success: true,
      messageId: message.sid,
      actualMessageSent: message.body,
      from: message.from,
      to: message.to,
      status: message.status,
      fullMessage: message // Include everything for debugging
    });

  } catch (error: any) {
    console.error('=== ERROR ===');
    console.error('Full error object:', JSON.stringify(error, null, 2));
    console.error('Stack trace:', error.stack);
    // Detailed error logging
    console.error('Detailed Twilio Error:', {
      code: error.code,
      message: error.message,
      moreInfo: error.moreInfo,
      status: error.status
    });

    return res.status(500).json({
      error: error.message,
      code: error.code,
      details: error
    });
  }
} 