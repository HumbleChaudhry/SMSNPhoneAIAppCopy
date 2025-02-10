import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';

// Explicitly log environment setup (redact sensitive parts)
console.log('Environment Check:', {
  NODE_ENV: process.env.NODE_ENV,
  VERCEL_ENV: process.env.VERCEL_ENV,
  hasTwilioSid: !!process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID,
  hasTwilioToken: !!process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN,
  twilioPhone: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
  // Log first few chars of sensitive data to verify it's there
  sidPrefix: process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID?.substring(0, 4),
  tokenPrefix: process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN?.substring(0, 4)
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Get credentials directly from environment with EXPO_PUBLIC prefix
  const accountSid = process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID;
  const authToken = process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN;
  const phoneNumber = process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER;

  // Validate configuration
  if (!accountSid || !authToken || !phoneNumber) {
    console.error('Missing Twilio configuration:', {
      hasSid: !!accountSid,
      hasToken: !!authToken,
      hasPhone: !!phoneNumber,
      envKeys: Object.keys(process.env)
    });

    return res.status(500).json({
      error: 'Twilio configuration missing',
      details: {
        hasSid: !!accountSid,
        hasToken: !!authToken,
        hasPhone: !!phoneNumber
      }
    });
  }

  const { to, body } = req.body;

  if (!to || !body) {
    return res.status(400).json({ 
      error: 'Missing required fields',
      received: { to, body }
    });
  }

  try {
    // Create client with explicit credentials
    const client = new twilio.Twilio(accountSid, authToken);
    
    console.log('Attempting to send message with:', {
      to,
      from: phoneNumber,
      bodyLength: body.length,
      hasClient: !!client,
      usingAccountSid: accountSid.substring(0, 4) // Log first 4 chars to verify
    });

    const message = await client.messages.create({
      body,
      to,
      from: phoneNumber
    });

    console.log('Message sent successfully:', {
      sid: message.sid,
      status: message.status
    });

    return res.status(200).json({
      success: true,
      messageId: message.sid,
      status: message.status,
      sentBody: message.body
    });

  } catch (error: any) {
    console.error('Detailed Twilio Error:', {
      message: error.message,
      code: error.code,
      status: error.status,
      moreInfo: error.moreInfo,
      stack: error.stack
    });

    return res.status(500).json({ 
      error: error.message,
      code: error.code,
      details: 'Check server logs for more information'
    });
  }
} 