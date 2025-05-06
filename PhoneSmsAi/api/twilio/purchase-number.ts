import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import { supabase } from '../../lib/supabase-api';
import { createTwilioClient, getTwilioCredentialInfo } from '../../lib/twilio-api';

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

  console.log('Purchase-number API endpoint called with body:', JSON.stringify(req.body));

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

    if (!specificNumber) {
      console.error('Missing required specific phone number to purchase');
      return res.status(400).json({ error: 'Missing specific phone number to purchase' });
    }
    
    console.log('Purchase parameters validated:', { 
      companyId, 
      specificNumber, 
      countryCode,
      areaCode
    });

    // Add this mapping to purchase-number.ts
    const countryCodeMap: Record<string, string> = {
      "1": "US",
      "44": "GB",
      "61": "AU",
      "64": "NZ", 
      "CA": "CA",
      "US": "US",
      "AU": "AU",
      "GB": "GB",
      "NZ": "NZ",
      // Add more as needed
    };

    // Handle both ISO country codes and dialing codes
    const isoCountryCode = countryCodeMap[countryCode] || "US";
    console.log(`Using ISO country code: ${isoCountryCode} for input: ${countryCode}`);

    // Initialize Twilio client with proper error handling
    let twilioClient;
    try {
      // Log the credential info for debugging
      const credentialInfo = getTwilioCredentialInfo();
      console.log('Twilio credential info:', credentialInfo);
      
      // Create the client using the helper
      twilioClient = createTwilioClient();
      
      console.log('Twilio client initialized successfully');
    } catch (twilioInitError) {
      console.error('Error initializing Twilio client:', twilioInitError);
      return res.status(500).json({ 
        error: 'Failed to initialize Twilio client',
        details: twilioInitError instanceof Error ? twilioInitError.message : 'Unknown error'
      });
    }

    console.log(`Attempting to purchase specific number: ${specificNumber}`);
    
    // Attempt to purchase the number directly using Twilio's IncomingPhoneNumbers API
    let purchasedNumber;
    try {
      // The phone number must be in E.164 format (+15551234567)
      // Ensure it has the + prefix
      const formattedNumber = specificNumber.startsWith('+') 
        ? specificNumber 
        : `+${specificNumber}`;
        
      console.log(`Using formatted number for purchase: ${formattedNumber}`);
      
      // Log the webhooks we're setting up
      const smsUrl = `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/incoming-message`;
      const statusCallback = `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/message-status`;
      
      console.log('Using webhook URLs:', {
        smsUrl,
        statusCallback
      });
        
      // Purchase the phone number
      purchasedNumber = await twilioClient.incomingPhoneNumbers.create({
        phoneNumber: formattedNumber,
        smsUrl,
        statusCallback,
        friendlyName: `Company ${companyId.substring(0, 8)}`
      });
      
      console.log(`Successfully purchased number: ${purchasedNumber.phoneNumber} (SID: ${purchasedNumber.sid})`);
    } catch (purchaseError) {
      // Special handling for common Twilio errors
      let errorDetails = 'Unknown error';
      let statusCode = 500;
      
      if (purchaseError instanceof Error) {
        errorDetails = purchaseError.message;
        
        // Handle specific known Twilio errors
        const twilioErr = purchaseError as any;
        if (twilioErr.code) {
          if (twilioErr.code === 20003) {
            errorDetails = 'Authentication failed. Please check your Twilio credentials.';
            statusCode = 401;
          } else if (twilioErr.code === 21421) {
            errorDetails = 'Phone number is not available for purchase.';
            statusCode = 400;
          } else if (twilioErr.code === 21422) {
            errorDetails = 'Invalid phone number format. Must be in E.164 format.';
            statusCode = 400;
          } else {
            errorDetails = `Twilio error ${twilioErr.code}: ${twilioErr.message}`;
          }
        }
      }
      
      console.error('Error purchasing phone number from Twilio:', purchaseError);
      return res.status(statusCode).json({ 
        error: 'Failed to purchase phone number from Twilio',
        details: errorDetails,
        code: (purchaseError as any)?.code
      });
    }

    // If we've reached here, the purchase was successful
    // Now associate with company if it's not a temporary ID
    if (companyId && !companyId.startsWith('temp-')) {
      try {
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
        } else {
          console.log(`Successfully associated number ${purchasedNumber.phoneNumber} with company ${companyId}`);
        }
      } catch (dbError) {
        console.error('Database error when updating company:', dbError);
        // Don't return error, we've already purchased the number
      }
    }

    return res.status(200).json({
      success: true,
      phoneNumber: purchasedNumber.phoneNumber,
      sid: purchasedNumber.sid
    });
  } catch (error) {
    console.error('Error in purchase-number endpoint:', error);
    return res.status(500).json({ 
      error: 'Failed to purchase phone number',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
} 