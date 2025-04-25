import { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../../lib/supabase-server';
import twilio from 'twilio';

// Add interface for company structure
interface Company {
  id: string;
  name: string;
  twilio_phone_number: string;
  [key: string]: any; // For other properties that may exist
}

const client = twilio(
  process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE,
  process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE
);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const reqBody = req.body;
    const { body, client_id } = reqBody;
    console.log('Received request:', { body, client_id });

    // Validate required fields
    if (!body || !client_id) {
      console.log('Missing fields:', { body, client_id });
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // At the very start of the handler function
    console.log('Environment check:', {
      SUPABASE_URL: process.env.SUPABASE_URL ? 'set' : 'missing',
      SERVICE_ROLE: process.env.SUPABASE_SERVICE_ROLE_KEY ? 'set' : 'missing',
      FULL_URL: process.env.SUPABASE_URL // Show full URL to verify it's correct
    });

    // Also modify the supabase client creation to log any issues
    const testQuery = async () => {
      try {
        const { data, error } = await supabase
          .from('clients')
          .select('count');
        
        console.log('Connection test:', {
          success: !!data,
          error,
          supabaseClient: !!supabase
        });
      } catch (e) {
        console.error('Supabase connection failed:', e);
      }
    };

    await testQuery();

    // At the start of the handler, test the query directly
    try {
      console.log('Testing direct query...');
      const { data, error } = await supabase
        .from('clients')
        .select('*');  // Get all clients first
      
      console.log('All clients:', {
        count: data?.length,
        firstClient: data?.[0],
        error,
        url: process.env.SUPABASE_URL,
        key: process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(-4)
      });

      // Then try the specific query
      const { data: specificClient, error: specificError } = await supabase
        .from('clients')
        .select('id, phone, company_id')
        .eq('id', client_id);

      console.log('Specific client query:', {
        client: specificClient,
        error: specificError,
        queriedId: client_id
      });
    } catch (e) {
      console.error('Query test failed:', e);
    }

    // Get client details for phone number
    const { data: clientData, error: clientError } = await supabase
      .from('clients')
      .select('id, phone, company_id')
      .eq('id', client_id)
      .single();

    console.log('Client data:', clientData, 'Error:', clientError);

    if (clientError) throw clientError;

    // Log Twilio credentials with more details
    console.log('Twilio Setup:', {
      accountSID: process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE?.slice(-4),
      authToken: process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE?.slice(-4),
      sidDefined: !!process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE,
      authTokenDefined: !!process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE,
      sidLength: process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE?.length,
      authTokenLength: process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE?.length
    });

    // First fetch the company's Twilio number
    const { data: company, error: companyError } = await supabase
      .rpc('find_company_by_id', { company_id_param: clientData.company_id })
      .single();

    if (companyError || !company || !(company as Company).twilio_phone_number) {
      return res.status(400).json({ 
        error: 'Company not found or no phone number assigned' 
      });
    }

    console.log(`[sendTwilioMsg] Company has phone number: ${(company as Company).twilio_phone_number}`);
    console.log(`[sendTwilioMsg] Sending Twilio message from ${(company as Company).twilio_phone_number} to ${clientData.phone}`);

    try {
      // Use the company's Twilio number from the database
      const twilioClient = twilio(
        process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE, 
        process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE
      );
      
      const twilioMessage = await twilioClient.messages.create({
        from: (company as Company).twilio_phone_number,
        to: clientData.phone,
        body: body
      });
      
      console.log('Twilio message sent successfully', {
        sid: twilioMessage.sid,
        status: twilioMessage.status
      });
    } catch (twilioError: any) {
      console.error('Twilio Error:', twilioError);
      return res.status(500).json({ error: 'Failed to send message via Twilio', details: twilioError.message });
    }

    // Create message in Supabase with all required fields
    const { data: message, error: messageError } = await supabase
      .from('messages')
      .insert({
        body: body,
        client_id: clientData.id,
        company_id: clientData.company_id,
        direction: 'outbound',
        status: 'pending',
        from_number: (company as Company).twilio_phone_number,
        to_number: clientData.phone,
        created_at: new Date().toISOString(),
        metadata: {
          // Include AI response flag and intent if provided
          is_ai_response: reqBody.is_ai_response || false, 
          intent: reqBody.intent || null,
          message_type: reqBody.messageType || null
        }
      })
      .select()
      .single();

    if (messageError) throw messageError;

    return res.status(200).json({
      ...message,
      status: 'sent'
    });
  } catch (error) {
    // Fix TypeScript error by properly typing the error
    const err = error as Error;
    console.error('Error sending message:', err);
    return res.status(500).json({ error: err.message || 'Failed to send message' });
  }
} 