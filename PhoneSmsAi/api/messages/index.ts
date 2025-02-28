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
    const { body, client_id } = req.body;
    console.log('Received request:', { body, client_id });

    // Validate required fields
    if (!body || !client_id) {
      console.log('Missing fields:', { body, client_id });
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // First check if client exists at all
    const { data: checkClient, error: checkError } = await supabase
      .from('clients')
      .select('*')  // Just get everything
      .eq('id', client_id);

    // Add more logging
    console.log('Basic client check:', {
      checkClient,
      checkError,
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
      serviceRole: process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(-4)
    });

    if (!checkClient) {
      return res.status(404).json({ error: `Client not found with ID: ${client_id}` });
    }

    if (checkError) {
      console.error('Client check error:', checkError);
      return res.status(500).json({ error: 'Failed to check client' });
    }

    // Get client details for phone number
    const { data: clientData, error: clientError } = await supabase
      .from('clients')
      .select('id, phone, company_id')
      .eq('id', client_id)
      .single();

    // Add more logging to debug
    console.log('Supabase query result:', {
      clientData,
      clientError,
      queriedId: client_id
    });

    if (!clientData) {
      return res.status(404).json({ error: `Client not found with ID: ${client_id}` });
    }

    if (clientError) {
      console.error('Client fetch error:', clientError);
      return res.status(500).json({ error: 'Failed to fetch client data' });
    }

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
        body,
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
      body,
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
    // Fix TypeScript error by properly typing the error
    const err = error as Error;
    console.error('Error sending message:', err);
    res.status(500).json({ error: err.message || 'Failed to send message' });
  }
} 