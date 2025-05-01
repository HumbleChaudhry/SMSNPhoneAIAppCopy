import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import axios from 'axios';

// Ensure proper credentials are used
const accountSid = process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE;
const authToken = process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE;

// Log credential status (without exposing actual values)
console.log(`Twilio credentials available: AccountSID=${!!accountSid}, AuthToken=${!!authToken}`);
console.log(`Environment check: NODE_ENV=${process.env.NODE_ENV}, VERCEL_ENV=${process.env.VERCEL_ENV}`);

// Initialize Twilio client only if credentials are available
const client = accountSid && authToken 
  ? twilio(accountSid, authToken)
  : null;

// Add country code mapping
const countryCodeMap: Record<string, string> = {
  "1": "US",
  "44": "GB",
  "61": "AU",
  "64": "NZ",
  "CA": "CA", // Direct mapping for ISO codes
  "US": "US",
  "GB": "GB",
  "AU": "AU",
  "NZ": "NZ",
  // Add more as needed
};

// Define interface for the phone number response
interface PhoneNumberData {
  phoneNumber: string;
  friendlyName: string;
  locality?: string;
  region?: string;
  postalCode?: string;
  capabilities: any;
  isTollFree?: boolean;
}

// Interface for Twilio's direct API response
interface TwilioPhoneNumber {
  phone_number: string;
  friendly_name: string;
  locality?: string;
  region?: string;
  postal_code?: string;
  capabilities: any;
}

// Test connectivity function
async function testConnectivity() {
  try {
    console.log('Testing internet connectivity...');
    const response = await axios.get('https://api.twilio.com', { 
      timeout: 5000,
      validateStatus: () => true // Accept any status code
    });
    console.log(`Connectivity test result: Status ${response.status}`);
    return true;
  } catch (error) {
    console.error('Connectivity test failed:', error);
    return false;
  }
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Log the complete request details
  console.log('Request details:', {
    method: req.method,
    query: req.query,
    headers: req.headers,
    url: req.url
  });

  // Check if Twilio client is initialized
  if (!client) {
    console.error('Twilio client not initialized - missing credentials');
    return res.status(500).json({
      error: 'Twilio client not initialized - missing credentials'
    });
  }

  // Test connectivity before making API calls
  const isConnected = await testConnectivity();
  if (!isConnected) {
    console.warn('Connectivity test failed - proceeding with caution');
  }

  try {
    const {
      areaCode,
      city,
      region,
      postalCode,
      countryCode = 'US',
      excludeTollFree = 'true'
    } = req.query as {
      areaCode?: string;
      city?: string;
      region?: string;
      postalCode?: string;
      countryCode?: string;
      excludeTollFree?: string;
    };

    // Validate country code
    if (!countryCode) {
      return res.status(400).json({ error: 'Country code is required' });
    }

    // Convert dialing code to ISO country code if needed
    const isoCountryCode = countryCodeMap[countryCode] || countryCode;
    console.log(`Looking for numbers in country: ${isoCountryCode} (input: ${countryCode})`);

    // Build search params for local numbers only
    const searchParams = {
      limit: 20,
      smsEnabled: true,
      voiceEnabled: true,
      excludeAllAddressRequired: true,
      excludeLocalAddressRequired: true,
      excludeForeignAddressRequired: true
    } as any; // Type assertion since we know these are valid Twilio params

    // Add location-based search parameters
    if (areaCode) {
      searchParams.areaCode = parseInt(areaCode, 10);
    }
    if (city) {
      searchParams.inLocality = city;
    }
    if (region) {
      searchParams.inRegion = region;
    }
    if (postalCode) {
      searchParams.inPostalCode = postalCode;
    }

    // Exclude toll-free numbers if specified
    if (excludeTollFree === 'true') {
      searchParams.excludeAllAddressRequired = true;
      searchParams.excludeLocalAddressRequired = true;
      searchParams.excludeForeignAddressRequired = true;
      // Additional check to filter out toll-free area codes
      const tollFreeAreaCodes = ['800', '888', '877', '866', '855', '844', '833'];
      if (areaCode && tollFreeAreaCodes.includes(areaCode)) {
        return res.status(400).json({ 
          error: 'Toll-free numbers are not supported' 
        });
      }
    }

    // Log the search parameters
    console.log('Searching with params:', { ...searchParams, country: isoCountryCode });

    // Try with a different endpoint if using the normal one fails
    const useAlternativeMethod = true;

    if (useAlternativeMethod) {
      console.log('Using alternative method to fetch phone numbers');
      try {
        // Build direct API URL to Twilio's REST API
        const twilioBaseUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/AvailablePhoneNumbers/${isoCountryCode}/Local.json`;
        
        // Convert searchParams to URL query params
        const queryParams = new URLSearchParams();
        Object.entries(searchParams).forEach(([key, value]) => {
          queryParams.append(key, String(value));
        });
        
        // Make direct HTTP request to Twilio API
        const response = await axios.get(`${twilioBaseUrl}?${queryParams.toString()}`, {
          auth: {
            username: accountSid || '',
            password: authToken || ''
          },
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        console.log(`Direct API call status: ${response.status}`);
        
        if (response.data && response.data.available_phone_numbers) {
          // Map the response to our format
          const numbers: PhoneNumberData[] = response.data.available_phone_numbers.map((number: TwilioPhoneNumber) => ({
            phoneNumber: number.phone_number,
            friendlyName: number.friendly_name,
            locality: number.locality,
            region: number.region,
            postalCode: number.postal_code,
            capabilities: number.capabilities
          }));
          
          console.log(`Found ${numbers.length} numbers via direct API call`);
          
          if (numbers.length === 0 && excludeTollFree !== 'strict') {
            // Try toll-free as fallback
            console.log('No local numbers found, trying toll-free via direct API');
            
            const tollFreeUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/AvailablePhoneNumbers/${isoCountryCode}/TollFree.json`;
            const tollFreeParams = new URLSearchParams();
            tollFreeParams.append('SmsEnabled', 'true');
            tollFreeParams.append('VoiceEnabled', 'true');
            tollFreeParams.append('Limit', '10');
            
            const tollFreeResponse = await axios.get(`${tollFreeUrl}?${tollFreeParams.toString()}`, {
              auth: {
                username: accountSid || '',
                password: authToken || ''
              },
              headers: {
                'Content-Type': 'application/json'
              }
            });
            
            if (tollFreeResponse.data && tollFreeResponse.data.available_phone_numbers) {
              const tollFreeNumbers = tollFreeResponse.data.available_phone_numbers.map((number: TwilioPhoneNumber) => ({
                phoneNumber: number.phone_number,
                friendlyName: number.friendly_name,
                locality: "Toll-Free",
                region: isoCountryCode,
                postalCode: number.postal_code,
                capabilities: number.capabilities,
                isTollFree: true
              }));
              
              numbers.push(...tollFreeNumbers);
              console.log(`Found ${tollFreeNumbers.length} toll-free numbers`);
            }
          }
          
          if (numbers.length > 0) {
            return res.status(200).json({
              success: true,
              numbers
            });
          }
        }
      } catch (directApiError) {
        console.error('Direct API call failed:', directApiError);
        // Continue to standard method if direct API fails
      }
    }

    // Search for available phone numbers using standard Twilio SDK
    console.log('Attempting to use Twilio SDK...');
    const availableNumbers = await client.availablePhoneNumbers(isoCountryCode)
      .local
      .list(searchParams);

    console.log(`Found ${availableNumbers.length} available numbers`);

    // Format the response
    const numbers: PhoneNumberData[] = availableNumbers.map(number => ({
      phoneNumber: number.phoneNumber,
      friendlyName: number.friendlyName,
      locality: number.locality,
      region: number.region,
      postalCode: number.postalCode,
      capabilities: number.capabilities
    }));

    // If no local numbers found, try toll-free as fallback
    if (numbers.length === 0 && excludeTollFree !== 'strict') {
      console.log('No local numbers found, trying toll-free numbers');
      const tollFreeNumbers = await client.availablePhoneNumbers(isoCountryCode)
        .tollFree
        .list({
          limit: 10,
          smsEnabled: true,
          voiceEnabled: true
        });

      const tollFreeFormatted: PhoneNumberData[] = tollFreeNumbers.map(number => ({
        phoneNumber: number.phoneNumber,
        friendlyName: number.friendlyName,
        locality: "Toll-Free",
        region: isoCountryCode,
        postalCode: number.postalCode || undefined,
        capabilities: number.capabilities,
        isTollFree: true
      }));

      numbers.push(...tollFreeFormatted);
    }

    // If we still have no numbers, return an appropriate error
    if (numbers.length === 0) {
      return res.status(404).json({
        error: 'No phone numbers available',
        message: `No phone numbers available in ${city || ''} ${region || ''} ${countryCode}. Please try a different location.`
      });
    }

    return res.status(200).json({
      success: true,
      numbers
    });

  } catch (error) {
    console.error('Error fetching available numbers:', error);
    
    // More detailed error logging
    if (error instanceof Error) {
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      
      // Check for network-related errors
      if (error.message.includes('Network request failed') || 
          error.message.includes('ENOTFOUND') ||
          error.message.includes('ETIMEDOUT') ||
          error.message.includes('ECONNREFUSED')) {
        console.error('NETWORK ERROR DETECTED: This appears to be a connectivity issue.');
      }
    }
    
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch available numbers',
      errorType: error instanceof Error ? error.name : 'Unknown',
      details: error instanceof Error ? error.stack : undefined
    });
  }
} 