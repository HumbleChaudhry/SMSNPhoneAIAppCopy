import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import { supabase } from '../../lib/supabase-api';

// Server-side function to handle SMS sending
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Simple API key check
  const { apiKey } = req.body;
  const validApiKey = process.env.SMS_API_KEY || 'default-key';
  
  if (apiKey !== validApiKey && process.env.NODE_ENV === 'production') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const { to, from, body, clientId, companyId } = req.body;
    
    if (!to || !body) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    // Use the from number provided or fall back to the default
    const fromNumber = from || process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER;

    // Initialize the Twilio client on the server side
    const twilioClient = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );

    // Send the message via Twilio
    const twilioResponse = await twilioClient.messages.create({
      body,
      from: fromNumber,
      to
    });

    console.log(`SMS sent via Twilio: ${twilioResponse.sid}`);

    // Optional: Store message in database if clientId and companyId are provided
    if (clientId && companyId) {
      await supabase
        .from('messages')
        .insert({
          body,
          from_number: fromNumber,
          to_number: to,
          direction: 'outbound',
          status: 'sent',
          client_id: clientId,
          company_id: companyId,
          is_ai_response: false,
          message_id: twilioResponse.sid
        });
    }

    // Return success response
    return res.status(200).json({ 
      success: true, 
      sid: twilioResponse.sid,
      status: twilioResponse.status,
      body: twilioResponse.body // Include the actual message sent (with Twilio trial prefix)
    });
  } catch (error: any) {
    console.error('SMS Sending Error:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to send SMS',
      code: error.code
    });
  }
} 