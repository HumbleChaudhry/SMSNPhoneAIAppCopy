import { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../../lib/supabase-server';
import twilio from 'twilio';

const client = twilio(
  process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID,
  process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN
);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { body, client_ids } = req.body;
    console.log('Received request:', { body, client_ids });

    // Validate required fields
    if (!body || !client_ids?.length) {
      console.log('Missing fields:', { body, client_ids });
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Get client details for phone number
    const { data: clientData, error: clientError } = await supabase
      .from('clients')
      .select('id, phone, company_id')
      .eq('id', client_ids[0])
      .single();

    console.log('Client data:', clientData, 'Error:', clientError);

    if (clientError) throw clientError;

    // Log Twilio credentials
    console.log('Twilio setup:', { 
      accountSid: process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID?.slice(-4),
      authToken: process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN?.slice(-4),
      phone: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER
    });

    // Create message in Supabase first
    const { data: message, error: messageError } = await supabase
      .from('messages')
      .insert({
        body: body,
        direction: 'outbound',
        status: 'pending',
        client_id: clientData.id,
        company_id: clientData.company_id,
        from_number: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
        to_number: clientData.phone,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (messageError) throw messageError;

    // Send via Twilio
    const twilioMessage = await client.messages.create({
      body: body,
      to: clientData.phone,
      from: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
    });

    // Update message with Twilio SID
    const { error: updateError } = await supabase
      .from('messages')
      .update({
        twilio_sid: twilioMessage.sid,
        status: 'sent',
      })
      .eq('id', message.id);

    if (updateError) throw updateError;

    res.status(200).json({
      ...message,
      twilio_sid: twilioMessage.sid,
      status: 'sent'
    });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Failed to send message' 
    });
  }
} 