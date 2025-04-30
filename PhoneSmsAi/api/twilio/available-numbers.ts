import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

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

    // Search for available phone numbers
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

    return res.status(200).json({
      success: true,
      numbers
    });

  } catch (error) {
    console.error('Error fetching available numbers:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch available numbers'
    });
  }
} 