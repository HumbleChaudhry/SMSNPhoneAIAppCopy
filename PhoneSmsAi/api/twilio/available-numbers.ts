import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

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
      countryCode = '1',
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

    // Search for available phone numbers
    const availableNumbers = await client.availablePhoneNumbers(countryCode)
      .local
      .list(searchParams);

    // Format the response
    const numbers = availableNumbers.map(number => ({
      phoneNumber: number.phoneNumber,
      friendlyName: number.friendlyName,
      locality: number.locality,
      region: number.region,
      postalCode: number.postalCode,
      capabilities: number.capabilities
    }));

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