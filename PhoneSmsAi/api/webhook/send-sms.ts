import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import { supabase } from '../../lib/supabase-api';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Parse the request body
  const body = req.body;
  
  // Simple API key check
  const { apiKey } = body;
  const validApiKey = process.env.SMS_API_KEY || 'default-key';
  
  if (apiKey !== validApiKey && process.env.NODE_ENV === 'production') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const { to, from, body: messageBody, clientId, companyId } = body;
    
    if (!to || !messageBody) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    // Use the from number provided, or get company's Twilio number, or fall back to the default
    let fromNumber = from;
    
    // If companyId is provided and no from number, get the company's Twilio number
    if (!fromNumber && companyId) {
      try {
        const { data: company } = await supabase
          .from('companies')
          .select('twilio_phone_number')
          .eq('id', companyId)
          .single();
          
        if (company?.twilio_phone_number) {
          fromNumber = company.twilio_phone_number;
        }
      } catch (error) {
        console.warn('Error getting company phone number:', error);
        // Continue with default number if there's an error
      }
    }
    
    // Fall back to default if still no from number
    if (!fromNumber) {
      // Try to find any active company with a valid Twilio number
      try {
        const { data: activeCompany } = await supabase
          .from('companies')
          .select('twilio_phone_number')
          .eq('status', 'active')
          .not('twilio_phone_number', 'is', null)
          .limit(1)
          .single();
          
        if (activeCompany?.twilio_phone_number) {
          fromNumber = activeCompany.twilio_phone_number;
          console.log(`Using number from active company: ${fromNumber}`);
        } else {
          throw new Error('No company with a valid Twilio number found');
        }
      } catch (error) {
        console.error('Unable to find a valid Twilio number:', error);
        return res.status(400).json({
          error: 'No Twilio phone number available to send message',
          details: 'Please assign a Twilio number to your company first'
        });
      }
    }

    // Initialize the Twilio client
    const twilioClient = twilio(
      process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE,
      process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE
    );

    // Send the message via Twilio
    const twilioResponse = await twilioClient.messages.create({
      body: messageBody,
      from: fromNumber,
      to
    });

    console.log(`SMS sent via Twilio: ${twilioResponse.sid}`);

    // Store message in database regardless of clientId (allowing null)
    if (companyId) {
      try {
        const { data: messageData, error: messageError } = await supabase
          .from('messages')
          .insert({
            body: messageBody,
            from_number: fromNumber,
            to_number: to,
            direction: 'outbound',
            status: 'sent',
            client_id: clientId || null, // Allow null client_id
            company_id: companyId,
            is_ai_response: false,
            message_id: twilioResponse.sid,
            created_at: new Date().toISOString()
          })
          .select('id')
          .single();
          
        if (messageError) {
          console.error('Error storing message in database:', messageError);
        } else {
          console.log(`Message stored in database with ID: ${messageData.id}`);
        }
      } catch (dbError) {
        console.error('Error storing message in database:', dbError);
        // Continue with success response even if database storage fails
      }
    }

    // Return success with Twilio response data
    return res.status(200).json({
      success: true,
      messageId: twilioResponse.sid,
      status: twilioResponse.status,
      from: fromNumber,
      to,
      body: messageBody
    });
  } catch (error) {
    console.error('Error sending SMS:', error);
    return res.status(500).json({
      error: 'Failed to send SMS',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
} 