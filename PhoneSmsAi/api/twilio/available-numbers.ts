import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import { supabase } from '../../lib/supabase-api';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  console.log('=== AVAILABLE NUMBERS API START ===');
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
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    const { companyId, userId, areaCode = '415', countryCode = '1', callbackUrl } = req.body;

    console.log('Parsed parameters:', { companyId, userId, areaCode, countryCode });

    if (!companyId || !userId) {
      console.log('Missing required parameters');
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    // Debug: Check the Supabase client configuration
    console.log('Supabase client URL:', process.env.SUPABASE_URL);
    console.log('Using Supabase service role key:', !!process.env.SUPABASE_SERVICE_ROLE_KEY);
    
    // Debug: Check if user exists in auth
    console.log('Checking if user exists...');
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, email')
      .eq('id', userId)
      .maybeSingle();
      
    console.log('User data:', userData);
    console.log('User error:', userError);

    // Debug: Check if company exists using direct query first
    console.log('Checking company using direct query...');
    const { data: directCompany, error: directCompanyError } = await supabase
      .from('companies')
      .select('id, name, twilio_phone_number')
      .eq('id', companyId)
      .maybeSingle();
      
    console.log('Direct company query result:', directCompany);
    console.log('Direct company query error:', directCompanyError);

    // Now try with security definer function
    console.log('Checking company using security definer function...');
    const { data: company, error: companyError } = await supabase
      .rpc('find_company_by_id', { company_id_param: companyId })
      .single();
    
    console.log('Security definer company result:', company);
    console.log('Security definer company error:', companyError);
    
    if (companyError || !company) {
      console.error('Error fetching company with security definer function:', companyError);
      return res.status(404).json({ error: 'Company not found' });
    }

    // Check if company already has a number
    console.log('Checking if company already has a phone number...');
    if (company?.twilio_phone_number) {
      console.log('Company already has a phone number:', company.twilio_phone_number);
      return res.status(200).json({ 
        success: true, 
        message: 'Company already has a phone number', 
        existingNumber: company.twilio_phone_number,
        availableNumbers: []
      });
    }

    // Debug: Check company-member relationship
    console.log('Debugging company-member relationship...');
    const { data: membershipData, error: membershipError } = await supabase
      .from('company_members')
      .select('*')
      .eq('company_id', companyId)
      .eq('user_id', userId);
      
    console.log('Membership data:', membershipData);
    console.log('Membership error:', membershipError);

    // Initialize Twilio client with callback URL awareness
    console.log('Initializing Twilio client...');
    const twilioClient = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN,
      {
        callbackUrl: callbackUrl || 'https://www.clientcomm.app/api/twilio/callback'
      }
    );

    console.log(`Searching for numbers with areaCode: ${areaCode}, countryCode: ${countryCode}`);

    // Map dialing code to ISO country code
    const countryCodeMap: Record<string, string> = {
      "1": "US",
      "44": "GB",
      "61": "AU",
      "64": "NZ",
      // Add more as needed
    };

    const isoCountryCode = countryCodeMap[countryCode] || "US";
    console.log(`Using ISO country code: ${isoCountryCode} for dialing code: ${countryCode}`);

    // Search for available phone numbers - get up to 10
    console.log('Making Twilio API call...');
    const availableNumbers = await twilioClient.availablePhoneNumbers(isoCountryCode)
      .local
      .list({ areaCode, limit: 10 });

    console.log(`Found ${availableNumbers?.length || 0} available numbers`);

    if (!availableNumbers || availableNumbers.length === 0) {
      console.log('No available numbers found');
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

    console.log('Returning success response with available numbers');
    // Return the available numbers
    return res.status(200).json({
      success: true,
      availableNumbers: formattedNumbers
    });
  } catch (error) {
    console.error('Error searching for phone numbers:', error);
    console.error('Error details:', error instanceof Error ? error.stack : 'Unknown error');
    return res.status(500).json({ 
      error: 'Failed to search for phone numbers',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  } finally {
    console.log('=== AVAILABLE NUMBERS API END ===');
  }
} 