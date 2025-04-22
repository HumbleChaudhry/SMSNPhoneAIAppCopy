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
    const { companyId, userId, areaCode = '415', countryCode = '1', specificNumber } = req.body;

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
      console.error('Error fetching company:', companyError);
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

    let phoneNumberToPurchase;

    if (specificNumber) {
      // User has selected a specific number to purchase
      phoneNumberToPurchase = specificNumber;
      console.log(`Using specific number provided by user: ${phoneNumberToPurchase}`);
    } else {
      // Search for available phone numbers
      console.log(`Searching for a number with area code ${areaCode} in country ${countryCode}`);
      const availableNumbers = await twilioClient.availablePhoneNumbers(countryCode)
        .local
        .list({ areaCode, limit: 1 });

      if (!availableNumbers || availableNumbers.length === 0) {
        return res.status(404).json({ error: 'No available phone numbers found' });
      }

      phoneNumberToPurchase = availableNumbers[0].phoneNumber;
      console.log(`Found available number: ${phoneNumberToPurchase}`);
    }

    // Purchase the phone number
    console.log(`Attempting to purchase number: ${phoneNumberToPurchase}`);
    const purchasedNumber = await twilioClient.incomingPhoneNumbers
      .create({
        phoneNumber: phoneNumberToPurchase,
        smsUrl: `${process.env.EXPO_PUBLIC_API_URL || 'https://phone-sms-ai.vercel.app'}/api/webhook/incoming-message`,
      });

    console.log(`Successfully purchased number: ${purchasedNumber.phoneNumber} (SID: ${purchasedNumber.sid})`);

    // Check if the twilio_phone_number column exists in the companies table
    const { data: columnExists } = await supabase.rpc('check_column_exists', {
      p_table_name: 'companies',
      p_column_name: 'twilio_phone_number'
    });
    
    if (!columnExists) {
      console.log('twilio_phone_number column does not exist in companies table');
      // Try creating the column if it doesn't exist
      try {
        await supabase.rpc('add_column_if_not_exists', {
          p_table_name: 'companies',
          p_column_name: 'twilio_phone_number',
          p_column_type: 'text'
        });
        console.log('Added twilio_phone_number column to companies table');
      } catch (columnError) {
        console.error('Error adding column:', columnError);
        // Continue anyway - we'll try the update in case the column exists but the check failed
      }
    }

    // Update the company with the new phone number
    const { error: updateError } = await supabase
      .from('companies')
      .update({ twilio_phone_number: purchasedNumber.phoneNumber })
      .eq('id', companyId);

    if (updateError) {
      console.error('Error updating company with phone number:', updateError);
      
      // If we fail to update the database, release the number
      try {
        await twilioClient.incomingPhoneNumbers(purchasedNumber.sid).remove();
        console.log(`Released phone number ${purchasedNumber.phoneNumber} due to database error`);
      } catch (releaseError) {
        console.error('Failed to release Twilio number after database error:', releaseError);
      }
      
      return res.status(500).json({ 
        error: 'Failed to assign phone number to company',
        details: updateError.message
      });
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