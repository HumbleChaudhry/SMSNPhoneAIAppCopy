import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import { supabase } from '../../lib/supabase-api';

// Define the company type
interface Company {
  id: string;
  name: string;
  twilio_phone_number?: string;
  [key: string]: any; // Allow other properties
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  console.log('=== RELEASE NUMBER API START ===');
  console.log('Request method:', req.method);

  if (req.method === 'OPTIONS') {
    console.log('Handling OPTIONS request');
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    console.log('Rejecting non-POST request:', req.method);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { companyId, userId } = req.body;

    if (!companyId || !userId) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    // Use security definer function to check if company exists
    const { data: company, error: companyError } = await supabase
      .rpc('find_company_by_id', { company_id_param: companyId })
      .single() as { data: Company | null, error: any };
    
    if (companyError || !company) {
      console.error('Error fetching company:', companyError);
      return res.status(404).json({ error: 'Company not found' });
    }

    if (!company.twilio_phone_number) {
      return res.status(400).json({ 
        error: 'Company does not have a Twilio phone number to release'
      });
    }

    // Check when the last number change occurred
    const { data: lastChange, error: changeError } = await supabase
      .from('phone_number_changes')
      .select('created_at')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
      .limit(1);

    if (lastChange && lastChange.length > 0) {
      // Calculate if it's been less than 3 months (90 days)
      const lastChangeDate = new Date(lastChange[0].created_at);
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      
      if (lastChangeDate > threeMonthsAgo) {
        return res.status(400).json({
          error: 'Phone number can only be changed once every 3 months',
          lastChange: lastChangeDate,
          nextAvailableDate: new Date(lastChangeDate.getTime() + (90 * 24 * 60 * 60 * 1000))
        });
      }
    }

    // Initialize Twilio client
    const twilioClient = twilio(
      process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE,
      process.env.TWILIO_AUTH_TOKEN
    );

    // Find the SID of the phone number using the Twilio API
    console.log('Finding phone number SID for:', company.twilio_phone_number);
    const phoneNumbersResponse = await twilioClient.incomingPhoneNumbers.list({
      phoneNumber: company.twilio_phone_number,
      limit: 1
    });

    if (!phoneNumbersResponse || phoneNumbersResponse.length === 0) {
      console.error('No phone number found with the given number:', company.twilio_phone_number);
      // Continue with database update since the number doesn't exist in Twilio
    } else {
      // Release the phone number in Twilio
      const phoneNumberSid = phoneNumbersResponse[0].sid;
      console.log(`Found phone number SID: ${phoneNumberSid}`);
      
      await twilioClient.incomingPhoneNumbers(phoneNumberSid).remove();
      console.log(`Successfully released phone number: ${company.twilio_phone_number}`);
    }

    // Update the company to remove the phone number
    const { error: updateError } = await supabase
      .from('companies')
      .update({ 
        twilio_phone_number: null 
      })
      .eq('id', companyId);

    if (updateError) {
      console.error('Error updating company:', updateError);
      return res.status(500).json({ 
        error: 'Failed to update company record',
        details: updateError.message
      });
    }

    // Record the number change
    const { error: recordError } = await supabase
      .from('phone_number_changes')
      .insert({
        company_id: companyId,
        user_id: userId,
        phone_number: company.twilio_phone_number,
        action: 'release'
      });

    if (recordError) {
      console.error('Error recording phone number change:', recordError);
      // Don't fail the operation if we can't record the change
    }

    return res.status(200).json({
      success: true,
      message: 'Phone number released successfully'
    });
  } catch (error) {
    console.error('Error releasing phone number:', error);
    return res.status(500).json({ 
      error: 'Failed to release phone number',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  } finally {
    console.log('=== RELEASE NUMBER API END ===');
  }
} 