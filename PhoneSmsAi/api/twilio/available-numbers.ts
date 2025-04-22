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
        existingNumber: company.twilio_phone_number,
        availableNumbers: []
      });
    }

    // Initialize Twilio client
    const twilioClient = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );

    console.log(`Searching for numbers with areaCode: ${areaCode}, countryCode: ${countryCode}`);

    // Search for available phone numbers - get up to 10
    const availableNumbers = await twilioClient.availablePhoneNumbers(countryCode)
      .local
      .list({ areaCode, limit: 10 });

    if (!availableNumbers || availableNumbers.length === 0) {
      return res.status(404).json({ 
        error: 'No available phone numbers found',
        message: `No phone numbers found with area code ${areaCode} in country code ${countryCode}`
      });
    }

    // Map the numbers to a simpler format
    const formattedNumbers = availableNumbers.map(num => ({
      phoneNumber: num.phoneNumber,
      friendlyName: num.friendlyName,
      locality: num.locality,
      region: num.region
    }));

    // Return the available numbers
    return res.status(200).json({
      success: true,
      availableNumbers: formattedNumbers
    });
  } catch (error) {
    console.error('Error searching for phone numbers:', error);
    return res.status(500).json({ 
      error: 'Failed to search for phone numbers',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
} 