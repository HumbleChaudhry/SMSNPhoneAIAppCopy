import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import { supabase } from '../../lib/supabase-api';
import { validateAddress, getAreaCodesForLocation } from '../utils/address-validator';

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
    const { companyId, userId, areaCode, countryCode = '1', callbackUrl, address } = req.body;

    console.log('Parsed parameters:', { companyId, userId, areaCode, countryCode, address });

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

    // Get the area codes to search for
    let areaCodesToTry: string[] = [];
    let validatedAddressInfo = null;
    
    // First, try to validate the company address to get relevant area codes
    if (company.address || address) {
      console.log('Validating address to get area codes...');
      validatedAddressInfo = await validateAddress(address || company.address);
      
      if (validatedAddressInfo) {
        console.log('Address validation successful:', validatedAddressInfo);
        
        // Update company with validated geo data if needed
        if (!company.city || !company.country) {
          console.log('Updating company with validated geo data...');
          await supabase
            .from('companies')
            .update({
              city: validatedAddressInfo.city,
              country: validatedAddressInfo.countryCode,
              // Store any other useful data
            })
            .eq('id', companyId);
        }
        
        // Use the area codes from the validated address
        if (validatedAddressInfo.areaCodes && validatedAddressInfo.areaCodes.length > 0) {
          areaCodesToTry = validatedAddressInfo.areaCodes;
          console.log('Using area codes from validated address:', areaCodesToTry);
        }
      } else {
        console.log('Address validation failed, falling back to defaults');
      }
    }
    
    // If we don't have area codes from the address or a manually specified one, use defaults
    if (areaCodesToTry.length === 0) {
      if (areaCode) {
        console.log(`Using manually specified area code: ${areaCode}`);
        areaCodesToTry = [areaCode];
      } else {
        console.log('No area codes from address and no manual specification, using popular area codes');
        areaCodesToTry = ['415', '212', '305', '213', '312'];
      }
    }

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

    // Try each area code until we find numbers
    console.log('Searching for numbers with area codes:', areaCodesToTry);
    let allAvailableNumbers: any[] = [];
    
    for (const areaCodeToTry of areaCodesToTry) {
      if (allAvailableNumbers.length >= 20) break; // Stop once we have enough numbers
      
      try {
        console.log(`Trying area code: ${areaCodeToTry}`);
        // Search for available phone numbers
        const newNumbers = await twilioClient.availablePhoneNumbers(isoCountryCode)
      .local
          .list({ 
            areaCode: areaCodeToTry, 
            limit: 20 - allAvailableNumbers.length,
            smsEnabled: true
          });
          
        if (newNumbers && newNumbers.length > 0) {
          console.log(`Found ${newNumbers.length} numbers with area code ${areaCodeToTry}`);
          allAvailableNumbers = [...allAvailableNumbers, ...newNumbers];
        }
      } catch (error) {
        console.error(`Error searching for numbers with area code ${areaCodeToTry}:`, error);
        // Continue to the next area code
      }
    }
    
    // If we still don't have enough numbers, try toll-free
    if (allAvailableNumbers.length < 10) {
      try {
        console.log('Searching for toll-free numbers as fallback');
        const tollFreeNumbers = await twilioClient.availablePhoneNumbers(isoCountryCode)
          .tollFree
          .list({ 
            limit: 10,
            smsEnabled: true
          });
          
        if (tollFreeNumbers && tollFreeNumbers.length > 0) {
          console.log(`Found ${tollFreeNumbers.length} toll-free numbers`);
          allAvailableNumbers = [...allAvailableNumbers, ...tollFreeNumbers];
        }
      } catch (error) {
        console.error('Error searching for toll-free numbers:', error);
      }
    }

    console.log(`Total available numbers found: ${allAvailableNumbers.length}`);

    if (allAvailableNumbers.length === 0) {
      console.log('No available numbers found');
      return res.status(404).json({ 
        error: 'No available phone numbers found',
        message: `No phone numbers found with any of the area codes: ${areaCodesToTry.join(', ')}`
      });
    }

    // Map the numbers to a simpler format with pricing info
    const formattedNumbers = allAvailableNumbers.map(num => ({
      phoneNumber: num.phoneNumber,
      friendlyName: num.friendlyName,
      locality: num.locality,
      region: num.region,
      capabilities: num.capabilities,
      isTollFree: num.phoneNumber.startsWith('+18') && ['00', '33', '44', '55', '66', '77', '88'].some(prefix => num.phoneNumber.includes(prefix)),
      price: {
        monthly: num.phoneNumber.startsWith('+18') && ['00', '33', '44', '55', '66', '77', '88'].some(prefix => num.phoneNumber.includes(prefix)) 
          ? '5.00' // Higher price for toll-free
          : '1.00', // Standard price
        purchase: '1.00' // One-time purchase fee
      }
    }));

    console.log('Returning success response with available numbers');
    
    // Return the available numbers along with address validation info
    return res.status(200).json({
      success: true,
      availableNumbers: formattedNumbers,
      addressInfo: validatedAddressInfo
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