import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';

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

  console.log('Direct-purchase API endpoint called with body:', JSON.stringify(req.body, null, 2));
  
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      console.error('Missing required phone number parameter');
      return res.status(400).json({ error: 'Missing required parameter: phoneNumber' });
    }
    
    // Format the phone number if needed
    const formattedNumber = phoneNumber.startsWith('+') 
      ? phoneNumber 
      : `+${phoneNumber}`;
    
    console.log('Formatted number for direct purchase:', formattedNumber);

    // Get Twilio credentials directly from environment
    const accountSid = process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE || process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE || process.env.TWILIO_AUTH_TOKEN_LIVE || process.env.TWILIO_AUTH_TOKEN;
    
    if (!accountSid || !authToken) {
      console.error('Missing Twilio credentials');
      return res.status(500).json({ error: 'Server configuration error: Missing Twilio credentials' });
    }

    console.log('Using Twilio credentials:', {
      accountSidExists: !!accountSid,
      authTokenExists: !!authToken,
      accountSidLength: accountSid ? accountSid.length : 0
    });
    
    // Create Twilio client
    const client = twilio(accountSid, authToken);
    
    // Purchase the phone number
    try {
      console.log('Attempting to purchase number directly via Twilio API');
      
      const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app';
      
      const purchasedNumber = await client.incomingPhoneNumbers.create({
        phoneNumber: formattedNumber,
        smsUrl: `${apiBaseUrl}/api/webhook/incoming-message`,
        statusCallback: `${apiBaseUrl}/api/webhook/message-status`,
        friendlyName: `Direct purchase ${new Date().toISOString().slice(0, 10)}`
      });
      
      console.log('Successfully purchased phone number:', {
        phoneNumber: purchasedNumber.phoneNumber,
        sid: purchasedNumber.sid
      });
      
      return res.status(200).json({
        success: true,
        phoneNumber: purchasedNumber.phoneNumber,
        sid: purchasedNumber.sid
      });
    } catch (purchaseError: any) {
      console.error('Twilio purchase error:', purchaseError);
      
      // Format error for response
      const errorResponse = {
        error: 'Failed to purchase phone number',
        details: purchaseError.message || 'Unknown error',
        code: purchaseError.code || 'unknown',
        status: purchaseError.status || 500,
        moreInfo: purchaseError.moreInfo || null
      };
      
      return res.status(purchaseError.status || 500).json(errorResponse);
    }
  } catch (error) {
    console.error('Unexpected error in direct-purchase endpoint:', error);
    return res.status(500).json({ 
      error: 'Server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
} 