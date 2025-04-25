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
    const { 
      companyId, 
      userId, 
      areaCode = '415', 
      countryCode = '1', 
      specificNumber,
      callbackUrl,
      deauthorizeUrl
    } = req.body;

    if (!companyId || !userId) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    // Use security definer function to check if company exists
    const { data: company, error: companyError } = await supabase
      .rpc('find_company_by_id', { company_id_param: companyId })
      .single();
    
    if (companyError || !company) {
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

    // Initialize Twilio client with callback URL awareness
    const twilioClient = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN,
      {
        callbackUrl: callbackUrl || 'https://www.clientcomm.app/api/twilio/callback',
        deauthorizeUrl: deauthorizeUrl || 'https://www.clientcomm.app/api/twilio/deauthorize'
      }
    );

    // Add this mapping to purchase-number.ts
    const countryCodeMap: Record<string, string> = {
      "1": "US",
      "44": "GB",
      "61": "AU",
      "64": "NZ",
      // Add more as needed
    };

    const isoCountryCode = countryCodeMap[countryCode] || "US";
    console.log(`Using ISO country code: ${isoCountryCode} for dialing code: ${countryCode}`);

    let phoneNumberToPurchase;

    if (specificNumber) {
      // User has selected a specific number to purchase
      phoneNumberToPurchase = specificNumber;
      console.log(`Using specific number provided by user: ${phoneNumberToPurchase}`);
    } else {
      // Search for available phone numbers
      console.log(`Searching for a number with area code ${areaCode} in country ${countryCode}`);
      const availableNumbers = await twilioClient.availablePhoneNumbers(isoCountryCode)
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
        smsUrl: `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/incoming-message`,
        // Add status callback URL for delivery receipts
        statusCallback: `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/message-status`,
      });

    console.log(`Successfully purchased number: ${purchasedNumber.phoneNumber} (SID: ${purchasedNumber.sid})`);

    // Update the company with the new phone number
    const { error: updateError } = await supabase
      .from('companies')
      .update({ 
        twilio_phone_number: purchasedNumber.phoneNumber
      })
      .eq('id', companyId);

    if (updateError) {
      console.error('Error updating company with phone number:', updateError);
      // Don't return error, we've already purchased the number
    }

    // Record the number change
    const { error: recordError } = await supabase
      .from('phone_number_changes')
      .insert({
        company_id: companyId,
        user_id: userId,
        phone_number: purchasedNumber.phoneNumber,
        action: 'purchase'
      });

    if (recordError) {
      console.error('Error recording phone number change:', recordError);
      // Don't fail the operation if we can't record the change
    }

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