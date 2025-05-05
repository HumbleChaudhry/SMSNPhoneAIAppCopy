import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import axios from 'axios';
import { LookupAddress } from 'dns';
import https from 'https';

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

// Area code lookup table for major cities
const AREA_CODE_TABLE: Record<string, number[]> = {
  'CA-ON-TORONTO':    [416, 647, 437],
  'CA-BC-VANCOUVER':  [604, 778, 236],
  'CA-AB-CALGARY':    [403, 587, 825, 368],
  'CA-AB-EDMONTON':   [780, 587, 825],
  'CA-QC-MONTREAL':   [514, 438, 263],
  'CA-ON-OTTAWA':     [613, 343],
  'US-CA-LOS ANGELES':[213, 323, 424],
  'US-NY-NEW YORK':   [212, 646, 332, 917, 929],
  'US-IL-CHICAGO':    [312, 773, 872],
  'US-TX-DALLAS':     [214, 469, 972],
  'US-FL-MIAMI':      [305, 786],
  'US-GA-ATLANTA':    [404, 470, 678],
};

// Helper function to create a lookup key for the area code table
const createAreaCodeKey = (country?: string, region?: string, city?: string) => {
  return [country, region, city?.toUpperCase()].filter(Boolean).join('-');
};

// Get potential area codes for a location
const getAreaCodesForLocation = (country?: string, region?: string, city?: string): number[] | undefined => {
  const key = createAreaCodeKey(country, region, city);
  return AREA_CODE_TABLE[key];
};

// Geocode an address to extract location components
const geocodeAddress = async (address: string): Promise<{
  country: string;
  region?: string;
  city?: string;
  postalCode?: string;
  lat?: number;
  lng?: number;
  areaCodes?: number[];
  formattedAddress?: string;
}> => {
  try {
    // Get Google Maps API key
    const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!googleMapsApiKey) {
      throw new Error('Google Maps API key not configured');
    }

    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${googleMapsApiKey}`;
    
    const response = await axios.get(url);
    const data = response.data;
    
    if (!data.results || data.results.length === 0) {
      throw new Error('Address not found');
    }
    
    // Get the first result
    const result = data.results[0];
    const components = result.address_components;
    
    // Extract location information
    const locationInfo: {
      country: string;
      region?: string;
      city?: string;
      postalCode?: string;
      lat?: number;
      lng?: number;
      areaCodes?: number[];
      formattedAddress?: string;
    } = {
      country: '',
      formattedAddress: result.formatted_address
    };
    
    // Process address components
    components.forEach((component: any) => {
      if (component.types.includes('country')) {
        locationInfo.country = component.short_name;
      }
      if (component.types.includes('administrative_area_level_1')) {
        locationInfo.region = component.short_name;
      }
      if (component.types.includes('locality')) {
        locationInfo.city = component.long_name;
      }
      if (component.types.includes('postal_code')) {
        locationInfo.postalCode = component.short_name;
      }
    });
    
    // Get coordinates
    if (result.geometry && result.geometry.location) {
      locationInfo.lat = result.geometry.location.lat;
      locationInfo.lng = result.geometry.location.lng;
    }
    
    // Look up area codes if we have country, region, and city
    if (locationInfo.country && locationInfo.region && locationInfo.city) {
      locationInfo.areaCodes = getAreaCodesForLocation(
        locationInfo.country, 
        locationInfo.region, 
        locationInfo.city
      );
    }
    
    console.log('Geocoded address result:', locationInfo);
    return locationInfo;
  } catch (error) {
    console.error('Error geocoding address:', error);
    throw error;
  }
};

// Set up HTTP debugging
// Create custom HTTP agents for different SSL validation settings
const secureHttpsAgent = new https.Agent({ 
  keepAlive: true,
  rejectUnauthorized: true, // Enforce SSL validation
  timeout: 15000
});

// For testing connectivity issues, provide an agent that ignores SSL errors
const relaxedHttpsAgent = new https.Agent({
  keepAlive: true,
  rejectUnauthorized: false, // Don't fail on SSL validation issues (use only for testing)
  timeout: 15000
});

// Default to secure agent
const httpsAgent = secureHttpsAgent;

// Set up Axios interceptors for detailed request/response logging
const setupAxiosInterceptors = () => {
  // Clear previous interceptors first
  axios.interceptors.request.clear();
  axios.interceptors.response.clear();
  
  // Add request interceptor
  axios.interceptors.request.use(request => {
    console.log('Starting Axios request:');
    console.log('  - URL:', request.url);
    console.log('  - Method:', request.method);
    console.log('  - Headers:', JSON.stringify(request.headers));
    
    // Add request ID for tracking
    if (request.headers) {
      request.headers['X-Request-Trace-ID'] = `trace-${Date.now()}`;
    }
    
    return request;
  }, error => {
    console.error('Axios request setup error:', error);
    return Promise.reject(error);
  });

  // Add response interceptor
  axios.interceptors.response.use(response => {
    console.log('Axios response received:');
    console.log('  - Status:', response.status, response.statusText);
    console.log('  - From URL:', response.config.url);
    console.log('  - Headers:', JSON.stringify(response.headers));
    return response;
  }, error => {
    console.error('Axios response error:');
    console.error('  - Error name:', error.name);
    console.error('  - Error message:', error.message);
    if (error.response) {
      console.error('  - Status:', error.response.status);
      console.error('  - Headers:', JSON.stringify(error.response.headers));
      console.error('  - Data:', error.response.data);
    } else if (error.request) {
      console.error('  - No response received');
      console.error('  - Request details:', JSON.stringify(error.request));
    } else {
      console.error('  - Error setting up request:', error.message);
    }
    return Promise.reject(error);
  });
};

// Call this to set up the interceptors
setupAxiosInterceptors();

// Add country code mapping
const countryCodeMap: Record<string, string> = {
  // Dial codes to ISO codes
  "1": "US",  // Default for North America (US)
  "1CA": "CA", // Special case for Canadian dial code
  "44": "GB",
  "61": "AU",
  "64": "NZ",
  // ISO codes (pass through)
  "CA": "CA",
  "US": "US",
  "GB": "GB",
  "AU": "AU",
  "NZ": "NZ",
  // Add more as needed
};

// Helper to determine if a string is an ISO country code
const isIsoCountryCode = (code: string): boolean => {
  return /^[A-Z]{2}$/.test(code);
};

// Helper to normalize region names for better matching
const normalizeRegionName = (region: string | undefined): string | undefined => {
  if (!region) return undefined;
  
  // Convert to lowercase for case-insensitive comparison
  const normalized = region.toLowerCase().trim();
  
  // Generic normalization - no special cases for specific countries
  return normalized;
};

// Helper function to get region/province/state abbreviation from common patterns
const getProvinceAbbreviation = (regionName: string | undefined): string | undefined => {
  if (!regionName) return undefined;
  
  // Check for common patterns like "Region Name (AB)" or "Region - AB"
  const abbreviationMatch = regionName.match(/\(([A-Z]{2})\)/) || regionName.match(/\s-\s([A-Z]{2})$/);
  if (abbreviationMatch && abbreviationMatch[1]) {
    return abbreviationMatch[1].toLowerCase();
  }
  
  // Generic function that works for all regions of all countries
  return undefined;
};

// Function to extract province abbreviation from region string like "Alberta (AB)"
const extractProvinceAbbreviation = (regionString: string | undefined): string | undefined => {
  if (!regionString) return undefined;
  
  // Look for abbreviation patterns in parentheses or after a dash
  const matches = regionString.match(/\(([A-Z]{2})\)/) || regionString.match(/\s-\s([A-Z]{2})$/);
  if (matches && matches[1]) {
    return matches[1].toLowerCase();
  }
  return undefined;
};

// Add postal code proximity helper function
const postalCodeMatches = (numberPostalCode: string | undefined, requestedPostalCode: string | undefined): boolean => {
  if (!numberPostalCode || !requestedPostalCode) return false;
  
  // Clean up postal codes (remove spaces, standardize format)
  const cleanNumberPostal = numberPostalCode.replace(/\s+/g, '').toUpperCase();
  const cleanRequestedPostal = requestedPostalCode.replace(/\s+/g, '').toUpperCase();
  
  // Exact match
  if (cleanNumberPostal === cleanRequestedPostal) return true;
  
  // For Canadian postal codes (format: A1A 1A1)
  if (/^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(cleanNumberPostal) && 
      /^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(cleanRequestedPostal)) {
    // Forward Sortation Area (FSA) match - first three characters
    if (cleanNumberPostal.substring(0, 3) === cleanRequestedPostal.substring(0, 3)) return true;
  }
  
  // For alphanumeric postal codes, check first two characters
  if (/^[A-Z]\d/.test(cleanNumberPostal) && /^[A-Z]\d/.test(cleanRequestedPostal)) {
    if (cleanNumberPostal.substring(0, 2) === cleanRequestedPostal.substring(0, 2)) return true;
  }
  
  // For US ZIP codes, check first 3 digits (same general area)
  if (/^\d{5}$/.test(cleanNumberPostal) && /^\d{5}$/.test(cleanRequestedPostal)) {
    if (cleanNumberPostal.substring(0, 3) === cleanRequestedPostal.substring(0, 3)) return true;
  }
  
  return false;
};

// Generic city matching function - works for any city worldwide
const isCityMatch = (numberLocality: string | undefined, requestedCity: string | undefined): boolean => {
  if (!numberLocality || !requestedCity) return false;
  
  const numberLower = numberLocality.toLowerCase().trim();
  const requestedLower = requestedCity.toLowerCase().trim();
  
  // Direct match
  if (numberLower === requestedLower) return true;
  
  // Handle different casings and special characters
  if (numberLower.replace(/[^a-z0-9]/g, '') === requestedLower.replace(/[^a-z0-9]/g, '')) {
    return true;
  }
  
  // Check if city name is contained within the locality (for city+district combinations)
  if (numberLower.includes(requestedLower) || requestedLower.includes(numberLower)) {
    return true;
  }
  
  return false;
};

// Update the isRegionMatch function
const isRegionMatch = (numberRegion: string | undefined, requestedRegion: string | undefined): boolean => {
  if (!numberRegion || !requestedRegion) return false;
  
  // Direct substring checks first (case insensitive)
  const numberLower = numberRegion.toLowerCase().trim();
  const requestedLower = requestedRegion.toLowerCase().trim();
  
  // Direct matches or substring matches
  if (numberLower === requestedLower || 
      numberLower.includes(requestedLower) || 
      requestedLower.includes(numberLower)) {
    return true;
  }
  
  // Normalize both regions - this is important for abbreviations in all countries
  // Example: CA abbreviations could be AB → Alberta, while U.S. could be CA → California
  const normalizedNumberRegion = normalizeRegionName(numberRegion);
  const normalizedRequestedRegion = normalizeRegionName(requestedRegion);
  
  // Direct match on normalized names
  if (normalizedNumberRegion === normalizedRequestedRegion) return true;
  
  // Check if abbreviations match
  const numberAbbr = extractProvinceAbbreviation(numberRegion);
  const requestedAbbr = getProvinceAbbreviation(normalizedRequestedRegion);
  
  if (numberAbbr && requestedAbbr && numberAbbr.toLowerCase() === requestedAbbr.toLowerCase()) {
    return true;
  }
  
  // Check for various region/province/state patterns
  const patternMatches = [
    // Check for "State, XX" or "XX State" patterns
    numberLower.includes(`${requestedLower},`),
    numberLower.includes(`(${requestedLower})`),
    numberLower.includes(`${requestedLower})`),
    numberLower.endsWith(requestedLower)
  ];
  
  return patternMatches.some(match => match === true);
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
  // Add DNS resolution check
  try {
    const dns = require('dns');
    console.log('Performing DNS lookup for api.twilio.com...');
    const addresses = await new Promise((resolve, reject) => {
      dns.lookup('api.twilio.com', { all: true }, (err: NodeJS.ErrnoException | null, addresses: LookupAddress[]) => {
        if (err) reject(err);
        else resolve(addresses);
      });
    });
    console.log('DNS lookup result:', JSON.stringify(addresses));
  } catch (dnsError) {
    console.error('DNS lookup failed:', dnsError);
  }
  
  try {
    console.log('Testing connectivity with strict SSL validation...');
    const secureResponse = await axios.get('https://api.twilio.com', { 
      timeout: 5000,
      validateStatus: () => true,
      headers: {
        'User-Agent': 'PhoneSmsAiApp/1.0',
        'X-Debug-Request-ID': `debug-${Date.now()}`
      },
      httpsAgent: secureHttpsAgent
    });
    console.log(`Secure connectivity test result: Status ${secureResponse.status}`);
    
    return true;
  } catch (secureError) {
    console.error('Secure connection test failed:', secureError);
    
    // If secure connection fails, try with relaxed SSL
    console.log('Testing connectivity with relaxed SSL validation...');
    try {
      const relaxedResponse = await axios.get('https://api.twilio.com', { 
        timeout: 5000,
        validateStatus: () => true,
        headers: {
          'User-Agent': 'PhoneSmsAiApp/1.0',
          'X-Debug-Request-ID': `debug-${Date.now()}-relaxed`
        },
        httpsAgent: relaxedHttpsAgent
      });
      console.log(`Relaxed connectivity test result: Status ${relaxedResponse.status}`);
      
      console.warn('WARNING: Connection succeeded with relaxed SSL, but failed with secure SSL. This indicates a potential SSL certificate issue.');
      return true;
    } catch (relaxedError) {
      console.error('Even relaxed connection test failed:', relaxedError);
      return false;
    }
  }
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // Enhanced request logging
  console.log('=== NEW REQUEST RECEIVED ===');
  console.log('Timestamp:', new Date().toISOString());
  console.log('Request method:', req.method);
  console.log('Request URL:', req.url);
  console.log('Request query params:', JSON.stringify(req.query));
  console.log('Request headers:', JSON.stringify(req.headers, null, 2));
  console.log('Request body preview:', req.body ? JSON.stringify(req.body).substring(0, 500) : 'No body');
  console.log('Request source IP:', req.headers['x-forwarded-for'] || 'Unknown');
  console.log('User agent:', req.headers['user-agent'] || 'Unknown');
  
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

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
    // Extract query parameters
    const {
      areaCode,
      city,
      region,
      postalCode,
      address,
      countryCode = 'US',
      countryIsoCode = '',
      excludeTollFree = 'true'
    } = req.query as {
      areaCode?: string;
      city?: string;
      region?: string;
      postalCode?: string;
      address?: string;
      countryCode?: string;
      countryIsoCode?: string;
      excludeTollFree?: string;
    };

    // Store original location info before any geocoding changes
    let originalLocation = {
      city,
      region,
      postalCode,
      countryCode,
      countryIsoCode
    };

    // Set up location parameters
    let searchParams = {
      areaCode,
      city,
      region,
      postalCode,
      countryCode,
      countryIsoCode
    };

    // Use address geocoding if provided
    if (address) {
      console.log(`Address provided: "${address}". Using geocoding to extract location details.`);
      
      try {
        // Geocode the address to get detailed location information
        const geocodedLocation = await geocodeAddress(address);
        console.log('Geocoded address successfully:', geocodedLocation);
        
        // Update search parameters with geocoded info
        searchParams = {
          ...searchParams,
          city: geocodedLocation.city || city,
          region: geocodedLocation.region || region,
          postalCode: geocodedLocation.postalCode || postalCode,
          countryCode: geocodedLocation.country || countryCode
        };
        
        // If we have area codes from our lookup table and no areaCode was specified
        if (!areaCode && geocodedLocation.areaCodes && geocodedLocation.areaCodes.length > 0) {
          searchParams.areaCode = geocodedLocation.areaCodes[0].toString();
          console.log(`Using area code ${searchParams.areaCode} from location lookup table`);
        }

        console.log('Updated search parameters from geocoding:', searchParams);
      } catch (geocodeError) {
        console.error('Error during geocoding:', geocodeError);
        // Continue with original parameters if geocoding fails
        console.log('Continuing with original parameters due to geocoding failure');
      }
    }

    // Validate country code
    if (!searchParams.countryCode && !searchParams.countryIsoCode) {
      return res.status(400).json({ error: 'Country code is required' });
    }

    // Determine the ISO country code
    let isoCountryCode;
    
    // If explicit ISO code provided, use it
    if (searchParams.countryIsoCode && isIsoCountryCode(searchParams.countryIsoCode)) {
      isoCountryCode = searchParams.countryIsoCode.toUpperCase();
      console.log(`Using explicitly provided ISO country code: ${isoCountryCode}`);
    } 
    // Special handling for North America (US/Canada)
    else if (searchParams.countryCode === '1') {
      console.log('Determining North American country (US/Canada) based on location...');
      // Check if we have region information that suggests Canada
      if (searchParams.region && ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 
                    'Newfoundland and Labrador', 'Nova Scotia', 'Ontario', 
                    'Prince Edward Island', 'Quebec', 'Saskatchewan',
                    'Northwest Territories', 'Nunavut', 'Yukon'].includes(searchParams.region)) {
        isoCountryCode = 'CA';
        console.log(`Setting country to CA based on Canadian region: ${searchParams.region}`);
      } 
      // Check for Canadian postal code format (A1A 1A1)
      else if (searchParams.postalCode && /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(searchParams.postalCode)) {
        isoCountryCode = 'CA';
        console.log(`Setting country to CA based on Canadian postal code format: ${searchParams.postalCode}`);
      }
      // Default to US
      else {
        isoCountryCode = 'US';
        console.log('No Canadian indicators found, defaulting to US');
      }
    }
    // Otherwise look up in map or default to the code itself
    else {
      isoCountryCode = countryCodeMap[searchParams.countryCode] || searchParams.countryCode;
      console.log(`Mapped dial code ${searchParams.countryCode} to ISO code ${isoCountryCode}`);
    }
    
    console.log(`Looking for numbers in country: ${isoCountryCode} (input code: ${searchParams.countryCode}, iso code: ${searchParams.countryIsoCode})`);
    
    // Direct API call with proper parameter casing and naming
    console.log('Making direct API call with proper Twilio parameter naming');
    
    // Build the base URL
    const twilioBaseUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/AvailablePhoneNumbers/${isoCountryCode}/Local.json`;
    
    // Create query params with exact Twilio parameter names (case-sensitive)
    const queryParams = new URLSearchParams();
    
    // Add parameters exactly as specified in Twilio API docs
    if (searchParams.areaCode) {
      queryParams.append('AreaCode', searchParams.areaCode);
      console.log(`Adding AreaCode parameter: ${searchParams.areaCode}`);
    }
    
    if (searchParams.city) {
      queryParams.append('InLocality', searchParams.city);
      console.log(`Adding InLocality parameter: ${searchParams.city}`);
    }
    
    if (searchParams.region) {
      queryParams.append('InRegion', searchParams.region);
      console.log(`Adding InRegion parameter: ${searchParams.region}`);
    }
    
    if (searchParams.postalCode) {
      queryParams.append('InPostalCode', searchParams.postalCode);
      console.log(`Adding InPostalCode parameter: ${searchParams.postalCode}`);
    }
    
    // Add capabilities filters
    queryParams.append('SmsEnabled', 'true');
    queryParams.append('VoiceEnabled', 'true');
    queryParams.append('MmsEnabled', 'true');
    
    // Set a higher page size to get more results
    queryParams.append('PageSize', '100');
    
    // Add URL for direct API call
    const fullUrl = `${twilioBaseUrl}?${queryParams.toString()}`;
    console.log('Making API call to URL:', fullUrl);
    console.log('Using auth credentials:', !!accountSid, !!authToken);
    
    // Make the direct API call
    const requestStart = Date.now();
    console.log('Starting API request at:', new Date().toISOString());
    
    try {
      const response = await axios.get(fullUrl, {
        auth: {
          username: accountSid || '',
          password: authToken || ''
        },
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'PhoneSmsAiApp/1.0',
          'X-Debug-Request-ID': `debug-${Date.now()}`
        },
        timeout: 15000,
        validateStatus: () => true,
        httpsAgent
      });
      
      const requestEnd = Date.now();
      console.log(`API request completed in ${requestEnd - requestStart}ms`);
      console.log(`Direct API call status: ${response.status}`);
      console.log('Response status text:', response.statusText);
      
      if (response.status === 200) {
        console.log('Response data preview:', JSON.stringify(response.data).substring(0, 200));
        
        if (response.data && response.data.available_phone_numbers) {
          const availableNumbers = response.data.available_phone_numbers;
          console.log(`Found ${availableNumbers.length} numbers via Twilio API`);
          
          if (availableNumbers.length === 0 && city) {
            // Try with just the region if city+region didn't work
            console.log('No numbers found with city and region, trying with just region');
            
            // Build a region-only query
            const regionQueryParams = new URLSearchParams();
            if (region) {
              regionQueryParams.append('InRegion', region);
              console.log(`Adding InRegion parameter: ${region}`);
            }
            
            // Add capabilities filters
            regionQueryParams.append('SmsEnabled', 'true');
            regionQueryParams.append('VoiceEnabled', 'true');
            regionQueryParams.append('MmsEnabled', 'true');
            regionQueryParams.append('PageSize', '100');
            
            const regionUrl = `${twilioBaseUrl}?${regionQueryParams.toString()}`;
            console.log('Making region-only API call to URL:', regionUrl);
            
            const regionResponse = await axios.get(regionUrl, {
              auth: {
                username: accountSid || '',
                password: authToken || ''
              },
              headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'PhoneSmsAiApp/1.0'
              },
              timeout: 15000,
              validateStatus: () => true,
              httpsAgent
            });
            
            if (regionResponse.status === 200 && 
                regionResponse.data && 
                regionResponse.data.available_phone_numbers && 
                regionResponse.data.available_phone_numbers.length > 0) {
              
              const regionNumbers = regionResponse.data.available_phone_numbers;
              console.log(`Found ${regionNumbers.length} numbers with region-only search`);
              
              // Map the numbers to our format
              const numbers = regionNumbers.map((number: TwilioPhoneNumber) => {
                let regionDisplay = number.region;
                if (isoCountryCode === 'CA' && number.region) {
                  const provinceAbbr = getProvinceAbbreviation(normalizeRegionName(number.region));
                  if (provinceAbbr) {
                    regionDisplay = `${number.region} (${provinceAbbr})`;
                  }
                }
                
                return {
                  phoneNumber: number.phone_number,
                  friendlyName: number.friendly_name,
                  locality: number.locality,
                  region: regionDisplay,
                  postalCode: number.postal_code,
                  capabilities: number.capabilities
                };
              });
              
              // Sort and categorize numbers
              const exactMatches: PhoneNumberData[] = [];
              const regionMatches: PhoneNumberData[] = [];
              const otherNumbers: PhoneNumberData[] = [];
              
              numbers.forEach((number: PhoneNumberData) => {
                if (region && number.region && 
                    isRegionMatch(number.region, region)) {
                  regionMatches.push(number);
                } else {
                  otherNumbers.push(number);
                }
              });
              
              console.log(`Categorized numbers - Region matches: ${regionMatches.length}, Others: ${otherNumbers.length}`);
              
              const sortedNumbers = [...regionMatches, ...otherNumbers];
              
      return res.status(200).json({ 
        success: true, 
                availableNumbers: sortedNumbers,
                filterStats: {
                  exactMatches: 0,
                  regionMatches: regionMatches.length,
                  otherNumbers: otherNumbers.length,
                  requestedCity: city,
                  requestedRegion: region
                }
              });
            }
            
            // If no results from either search, return empty with helpful message
            return res.status(200).json({
              success: true,
              availableNumbers: [],
              message: 'No phone numbers available for this location at the moment.',
              suggestion: `Try again later as phone number inventory changes frequently. You might try searching with a different area in ${region}.`
            });
          } else if (availableNumbers.length > 0) {
            // Map the response to our format
            const numbers: PhoneNumberData[] = availableNumbers.map((number: TwilioPhoneNumber) => {
              // For Canadian provinces, add the abbreviation if available
              let regionDisplay = number.region;
              if (isoCountryCode === 'CA' && number.region) {
                const provinceAbbr = getProvinceAbbreviation(normalizeRegionName(number.region));
                if (provinceAbbr) {
                  regionDisplay = `${number.region} (${provinceAbbr})`;
                }
              }
              
              return {
                phoneNumber: number.phone_number,
                friendlyName: number.friendly_name,
                locality: number.locality,
                region: regionDisplay,
                postalCode: number.postal_code,
                capabilities: number.capabilities
              };
            });
            
            console.log(`Mapped ${numbers.length} total numbers`);
            
            // Sort the phone numbers to prioritize the requested region and city
            if (numbers.length > 0) {
              // First, categorize numbers by location relevance
              const exactMatches: PhoneNumberData[] = [];
              const cityMatches: PhoneNumberData[] = [];
              const regionMatches: PhoneNumberData[] = [];
              const otherNumbers: PhoneNumberData[] = [];
              
              // Process each number
              numbers.forEach((number: PhoneNumberData) => {
                // Check for exact match (city and region)
                if (city && region && 
                    number.locality && number.region &&
                    isCityMatch(number.locality, city) &&
                    isRegionMatch(number.region, region)) {
                  exactMatches.push(number);
                }
                // Check for city match
                else if (city && number.locality && 
                    isCityMatch(number.locality, city)) {
                  cityMatches.push(number);
                }
                // Check for region match
                else if (region && number.region && 
                    isRegionMatch(number.region, region)) {
                  regionMatches.push(number);
                }
                // Everything else
                else {
                  otherNumbers.push(number);
                }
              });
              
              // Log the filtering results
              console.log(`Location-based filtering results: 
                Exact matches (city + region): ${exactMatches.length}
                City matches: ${cityMatches.length}
                Region matches: ${regionMatches.length}
                Other numbers: ${otherNumbers.length}`);
              
              // Combine the arrays with priority order
              const sortedNumbers = [...exactMatches, ...cityMatches, ...regionMatches, ...otherNumbers];
              
              return res.status(200).json({ 
                success: true, 
                availableNumbers: sortedNumbers,
                filterStats: {
                  exactMatches: exactMatches.length,
                  cityMatches: cityMatches.length,
                  regionMatches: regionMatches.length,
                  otherNumbers: otherNumbers.length,
                  requestedCity: city,
                  requestedRegion: region
                }
              });
            }
          }
        }
      }
      
      // If we reach here, we've tried all direct API methods and found no numbers
      return res.status(200).json({
        success: true,
        availableNumbers: [],
        message: 'No phone numbers available for this location at the moment.',
        suggestion: `Try again later as phone number inventory changes frequently.${city ? ` You might try searching for just ${region} without specifying a city.` : ''}`
      });
    } catch (apiError) {
      console.error('Direct API call failed:', apiError);
      
      return res.status(500).json({
        success: false,
        error: apiError instanceof Error ? apiError.message : 'Failed to fetch available numbers',
        message: 'Error connecting to phone number service. Please try again later.'
      });
    }
  } catch (error) {
    console.error('=== ERROR ENCOUNTERED ===');
    console.error('Timestamp:', new Date().toISOString());
    console.error('Error fetching available numbers:');
    
    // Log request details for context
    console.error('Request details when error occurred:');
    console.error('  - Method:', req.method);
    console.error('  - URL:', req.url);
    console.error('  - Query:', JSON.stringify(req.query));
    
    // More detailed error logging
    if (error instanceof Error) {
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      
      // Return a user-friendly message for network issues
      if (error.message.includes('Network') || 
          error.message.includes('ENOTFOUND') ||
          error.message.includes('ETIMEDOUT') ||
          error.message.includes('ECONNREFUSED')) {
        console.error('NETWORK ERROR DETECTED: This appears to be a connectivity issue.');
        
        return res.status(503).json({
          error: 'Network connectivity issue',
          message: 'We are having trouble connecting to our phone provider. Please try again in a few minutes.',
          retryable: true
        });
      }
      
      // Check for Twilio-specific errors
      if (error.name === 'TwilioError' || 
          error.name === 'RestException' ||
          (typeof error === 'object' && error !== null && 'code' in error && 'moreInfo' in error)) {
        console.error('Twilio API error detected:');
        
        // Handle specific Twilio error codes with user-friendly messages
        const twilioCode = (error as any).code;
        if (twilioCode === 20003) {
          return res.status(503).json({
            error: 'Authentication error',
            message: 'We are having trouble connecting to our phone provider. Please try again in a few minutes.',
            retryable: true
          });
        } else if (twilioCode === 20404) {
          // Get the request params from the outer scope
          const queryCity = req.query.city as string | undefined;
          const queryRegion = req.query.region as string | undefined;
          
          // Instead of error, return success with empty array and suggestion
    return res.status(200).json({
      success: true,
            availableNumbers: [],
            message: 'Refreshing phone number inventory. Please try again in a moment.',
            suggestion: `Available phone numbers change frequently. ${queryCity ? `Try broadening your search beyond ${queryCity}.` : queryRegion ? `Try a different location in ${queryRegion}.` : 'Try a different location.'}`,
            retryable: true
          });
        }
      }
    }
    
    return res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Failed to fetch available numbers',
      errorType: error instanceof Error ? error.name : 'Unknown',
      details: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString(),
      requestId: req.headers['x-request-id'] || 'unknown'
    });
  }
} 