import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import { supabase } from '../../lib/supabase-api';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { companyId, userId, areaCode = '415', countryCode = '1' } = req.body;

    if (!companyId || !userId) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    // Validate that user has access to this company
    const { data: companyMember, error: memberError } = await supabase
      .from('company_members')
      .select('role')
      .eq('company_id', companyId)
      .eq('user_id', userId)
      .single();

    if (memberError || !companyMember) {
      return res.status(403).json({ error: 'User does not have access to this company' });
    }

    // Check if company already has a number
    const { data: company, error: companyError } = await supabase
      .from('companies')
      .select('twilio_phone_number')
      .eq('id', companyId)
      .single();

    if (companyError) {
      return res.status(404).json({ error: 'Company not found' });
    }

    if (company?.twilio_phone_number) {
      return res.status(200).json({ 
        success: true, 
        message: 'Company already has a phone number', 
        phoneNumber: company.twilio_phone_number 
      });
    }

    // Initialize Twilio client
    const twilioClient = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );

    // Search for available phone numbers
    const availableNumbers = await twilioClient.availablePhoneNumbers(countryCode)
      .local
      .list({ areaCode, limit: 1 });

    if (!availableNumbers || availableNumbers.length === 0) {
      return res.status(404).json({ error: 'No available phone numbers found' });
    }

    // Purchase the phone number
    const purchasedNumber = await twilioClient.incomingPhoneNumbers
      .create({
        phoneNumber: availableNumbers[0].phoneNumber,
        smsUrl: `${process.env.EXPO_PUBLIC_API_URL || 'https://phone-sms-ai.vercel.app'}/api/webhook/incoming-message`,
      });

    // Update the company with the new phone number
    const { error: updateError } = await supabase
      .from('companies')
      .update({ twilio_phone_number: purchasedNumber.phoneNumber })
      .eq('id', companyId);

    if (updateError) {
      // If we fail to update the database, release the number
      try {
        await twilioClient.incomingPhoneNumbers(purchasedNumber.sid).remove();
      } catch (releaseError) {
        console.error('Failed to release Twilio number after database error:', releaseError);
      }
      
      return res.status(500).json({ error: 'Failed to assign phone number to company' });
    }

    // Return success response
    return res.status(200).json({
      success: true,
      phoneNumber: purchasedNumber.phoneNumber,
      sid: purchasedNumber.sid
    });
  } catch (error) {
    console.error('Error purchasing phone number:', error);
    return res.status(500).json({ 
      error: 'Failed to purchase phone number',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
} 