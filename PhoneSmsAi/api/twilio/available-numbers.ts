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
  
  // Canadian province normalizations (add abbreviations and full names)
  const canadianProvinceMap: Record<string, string> = {
    // Full names to standardized
    'alberta': 'alberta',
    'british columbia': 'british columbia',
    'manitoba': 'manitoba',
    'new brunswick': 'new brunswick',
    'newfoundland and labrador': 'newfoundland and labrador',
    'newfoundland': 'newfoundland and labrador',
    'labrador': 'newfoundland and labrador',
    'nova scotia': 'nova scotia',
    'northwest territories': 'northwest territories',
    'nunavut': 'nunavut',
    'ontario': 'ontario',
    'prince edward island': 'prince edward island',
    'pei': 'prince edward island',
    'quebec': 'quebec',
    'saskatchewan': 'saskatchewan',
    'yukon': 'yukon',
    
    // Province codes to standardized
    'ab': 'alberta',
    'bc': 'british columbia',
    'mb': 'manitoba',
    'nb': 'new brunswick',
    'nl': 'newfoundland and labrador',
    'ns': 'nova scotia',
    'nt': 'northwest territories',
    'nu': 'nunavut',
    'on': 'ontario',
    'pe': 'prince edward island',
    'qc': 'quebec',
    'sk': 'saskatchewan',
    'yt': 'yukon',
  };
  
  // For Canada, try to standardize province names
  return canadianProvinceMap[normalized] || normalized;
};

// Add province abbreviation helper function
// Helper function to get province abbreviation
const getProvinceAbbreviation = (provinceName: string | undefined): string | undefined => {
  if (!provinceName) return undefined;
  
  const provinceMap: Record<string, string> = {
    'alberta': 'AB',
    'british columbia': 'BC',
    'manitoba': 'MB',
    'new brunswick': 'NB',
    'newfoundland and labrador': 'NL',
    'nova scotia': 'NS',
    'northwest territories': 'NT',
    'nunavut': 'NU',
    'ontario': 'ON',
    'prince edward island': 'PE',
    'quebec': 'QC',
    'saskatchewan': 'SK',
    'yukon': 'YT',
  };
  
  const normalizedName = provinceName.toLowerCase().trim();
  return provinceMap[normalizedName];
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

// Map of Canadian provinces to area codes
const canadianProvinceCodes: Record<string, string[]> = {
  'alberta': ['403', '587', '780', '825'],
  'british columbia': ['236', '250', '604', '672', '778'],
  'manitoba': ['204', '431'],
  'new brunswick': ['506'],
  'newfoundland and labrador': ['709'],
  'northwest territories': ['867'],
  'nova scotia': ['782', '902'],
  'nunavut': ['867'],
  'ontario': ['226', '249', '289', '343', '365', '416', '437', '519', '548', '613', '647', '705', '807', '905'],
  'prince edward island': ['782', '902'],
  'quebec': ['418', '438', '450', '514', '579', '581', '819', '873'],
  'saskatchewan': ['306', '639'],
  'yukon': ['867']
};

// Function to extract province abbreviation from region string like "Alberta (AB)"
const extractProvinceAbbreviation = (regionString: string | undefined): string | undefined => {
  if (!regionString) return undefined;
  
  const matches = regionString.match(/\(([A-Z]{2})\)/);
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
    
    // Special case for Calgary postal codes - T1Y, T2E, T3K etc.
    if (cleanNumberPostal.startsWith('T') && cleanRequestedPostal.startsWith('T')) {
      // Area code match (e.g., T3)
      if (cleanNumberPostal.substring(0, 2) === cleanRequestedPostal.substring(0, 2)) return true;
    }
  }
  
  // For US ZIP codes, check first 3 digits (same general area)
  if (/^\d{5}$/.test(cleanNumberPostal) && /^\d{5}$/.test(cleanRequestedPostal)) {
    if (cleanNumberPostal.substring(0, 3) === cleanRequestedPostal.substring(0, 3)) return true;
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
  
  // Normalize both regions
  const normalizedNumberRegion = normalizeRegionName(numberRegion);
  const normalizedRequestedRegion = normalizeRegionName(requestedRegion);
  
  // Direct match on normalized names
  if (normalizedNumberRegion === normalizedRequestedRegion) return true;
  
  // Check if abbreviations match for Canadian provinces
  const numberAbbr = extractProvinceAbbreviation(numberRegion);
  const requestedAbbr = getProvinceAbbreviation(normalizedRequestedRegion);
  
  if (numberAbbr && requestedAbbr && numberAbbr.toLowerCase() === requestedAbbr.toLowerCase()) {
    return true;
  }
  
  // Special case for Alberta
  if (requestedLower === 'alberta' || requestedLower === 'ab') {
    return (
      numberLower.includes('alberta') || 
      numberLower.includes('ab ') || 
      numberLower.includes('(ab)') || 
      numberLower.includes('ab,') ||
      numberLower.includes('ab)')
    );
  }
  
  // Special case for other provinces
  const provincePatterns: Record<string, string[]> = {
    'british columbia': ['bc', 'b.c.'],
    'ontario': ['on', 'ont'],
    'quebec': ['qc', 'que', 'québec'],
    'nova scotia': ['ns'],
    'new brunswick': ['nb'],
    'manitoba': ['mb'],
    'saskatchewan': ['sk', 'sask'],
    'newfoundland': ['nl', 'nfld'],
    'prince edward island': ['pe', 'pei', 'p.e.i.'],
    'yukon': ['yt', 'yk'],
    'northwest territories': ['nt', 'n.w.t.'],
    'nunavut': ['nu']
  };
  
  // Check against province patterns
  for (const [province, patterns] of Object.entries(provincePatterns)) {
    if (requestedLower === province || patterns.includes(requestedLower)) {
      return (
        numberLower.includes(province) || 
        patterns.some(p => 
          numberLower.includes(p + ' ') || 
          numberLower.includes('(' + p + ')') ||
          numberLower.includes(p + ',') ||
          numberLower.includes(p + ')')
        )
      );
    }
  }
  
  return false;
};

// Add city match function with special handling for Calgary and other major Canadian cities
const isCityMatch = (numberLocality: string | undefined, requestedCity: string | undefined): boolean => {
  if (!numberLocality || !requestedCity) return false;
  
  const numberLower = numberLocality.toLowerCase().trim();
  const requestedLower = requestedCity.toLowerCase().trim();
  
  // Direct match
  if (numberLower === requestedLower) return true;
  
  // Handle special cases like "Calgary" vs "CALGARY" vs "calgary"
  if (numberLower.replace(/[^a-z0-9]/g, '') === requestedLower.replace(/[^a-z0-9]/g, '')) {
    return true;
  }
  
  // Special case for Calgary suburbs
  if (requestedLower === 'calgary') {
    const calgarySuburbs = [
      'airdrie', 'cochrane', 'chestermere', 'okotoks', 'high river', 
      'strathmore', 'crossfield', 'langdon', 'balzac', 'rocky view'
    ];
    if (calgarySuburbs.includes(numberLower)) return true;
  }
  
  return false;
};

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
    const {
      areaCode,
      city,
      region,
      postalCode,
      countryCode = 'US',
      countryIsoCode = '',
      excludeTollFree = 'true'
    } = req.query as {
      areaCode?: string;
      city?: string;
      region?: string;
      postalCode?: string;
      countryCode?: string;
      countryIsoCode?: string;
      excludeTollFree?: string;
    };

    // Validate country code
    if (!countryCode && !countryIsoCode) {
      return res.status(400).json({ error: 'Country code is required' });
    }

    // Determine the ISO country code
    let isoCountryCode;
    
    // If explicit ISO code provided, use it
    if (countryIsoCode && isIsoCountryCode(countryIsoCode)) {
      isoCountryCode = countryIsoCode.toUpperCase();
    } 
    // Special handling for North America (US/Canada)
    else if (countryCode === '1') {
      // Check if we have region information that suggests Canada
      if (region && ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 
                    'Newfoundland and Labrador', 'Nova Scotia', 'Ontario', 
                    'Prince Edward Island', 'Quebec', 'Saskatchewan'].includes(region)) {
        isoCountryCode = 'CA';
      } 
      // Check for Canadian postal code format (A1A 1A1)
      else if (postalCode && /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(postalCode)) {
        isoCountryCode = 'CA';
      }
      // Default to US
      else {
        isoCountryCode = 'US';
      }
    }
    // Otherwise look up in map or default to the code itself
    else {
      isoCountryCode = countryCodeMap[countryCode] || countryCode;
    }
    
    console.log(`Looking for numbers in country: ${isoCountryCode} (input code: ${countryCode}, iso code: ${countryIsoCode})`);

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
      console.log(`Using area code: ${areaCode} for search`);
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

    // Special handling for Canadian numbers
    if (isoCountryCode === 'CA') {
      console.log('Canadian number search - using Canada-specific logic');
      
      // If we have a region, log the possible area codes for this region
      const normalizedRegion = normalizeRegionName(region);
      if (normalizedRegion && canadianProvinceCodes[normalizedRegion]) {
        const regionAreaCodes = canadianProvinceCodes[normalizedRegion];
        console.log(`Region ${region} has these area codes: ${regionAreaCodes.join(', ')}`);
      }
      
      // For Canadian searches, we will focus primarily on the region rather than area code
      // This allows Twilio to find all available numbers in the province
      if (region) {
        console.log(`Focusing search on Canadian region: ${region}`);
        searchParams.inRegion = region;
      }
      
      // If city is specified, include it to narrow down the search
      if (city) {
        console.log(`Including city in search: ${city}`);
        searchParams.inLocality = city;
      }

      // If we have a specific area code from the region, try using it
      if (normalizedRegion && canadianProvinceCodes[normalizedRegion] && !areaCode) {
        // We'll try each area code in sequence until we find numbers
        const regionAreaCodes = canadianProvinceCodes[normalizedRegion];
        // We don't set areaCode directly here, we'll do a multi-search in the API call
        console.log(`Will try area codes for ${region}: ${regionAreaCodes.join(', ')}`);
      }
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
        // For Canadian searches, focus on region-based search
        if (isoCountryCode === 'CA') {
          console.log('Performing Canadian region-based search');
        }

        // Build direct API URL to Twilio's REST API
        const twilioBaseUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/AvailablePhoneNumbers/${isoCountryCode}/Local.json`;
        
        // Convert searchParams to URL query params
        const queryParams = new URLSearchParams();
        Object.entries(searchParams).forEach(([key, value]) => {
          queryParams.append(key, String(value));
        });
        
        // Log the complete URL we're calling
        const fullUrl = `${twilioBaseUrl}?${queryParams.toString()}`;
        console.log('Making API call to complete URL:', fullUrl);
        console.log('Using auth credentials:', !!accountSid, !!authToken);
        
        // Add network trace
        console.log('Network trace before API call:');
        try {
          const { exec } = require('child_process');
          exec('traceroute -n -w 1 -q 1 api.twilio.com', (error: Error | null, stdout: string, stderr: string) => {
            if (error) {
              console.log('Traceroute failed:', error);
              return;
            }
            console.log('Traceroute results:', stdout || stderr);
          });
        } catch (traceError) {
          console.log('Failed to run traceroute:', traceError);
        }
        
        // Make direct HTTP request to Twilio API with additional debugging
        const requestStart = Date.now();
        console.log('Starting API request at:', new Date().toISOString());
        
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
          timeout: 15000, // Increase timeout for better debugging
          validateStatus: () => true, // Accept any status code for debugging
          httpsAgent // Use our custom agent
        });
        
        const requestEnd = Date.now();
        console.log(`API request completed in ${requestEnd - requestStart}ms`);
        console.log(`Direct API call status: ${response.status}`);
        console.log('Response status text:', response.statusText);
        console.log('Response headers:', JSON.stringify(response.headers));
        
        if (response.data && response.data.available_phone_numbers) {
          // Map the response to our format
          const numbers: PhoneNumberData[] = response.data.available_phone_numbers.map((number: TwilioPhoneNumber) => {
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
          
          console.log(`Found ${numbers.length} numbers via direct API call`);
          
          // Sort the phone numbers to prioritize the requested region and city
          if (numbers.length > 0) {
            // First, categorize numbers by location relevance
            const exactMatches: PhoneNumberData[] = [];
            const postalMatches: PhoneNumberData[] = [];
            const cityMatches: PhoneNumberData[] = [];
            const regionMatches: PhoneNumberData[] = [];
            const otherNumbers: PhoneNumberData[] = [];
            
            // Process each number
            numbers.forEach(number => {
              // Check if this number matches postal code
              if (postalCode && postalCodeMatches(number.postalCode, postalCode)) {
                // If it also matches city and region, it's an exact match
                if (
                  city && 
                  region && 
                  isCityMatch(number.locality, city) &&
                  isRegionMatch(number.region, region)
                ) {
                  exactMatches.push(number);
                } else {
                  postalMatches.push(number);
                }
              }
              // Check if this number matches both city and region (exact match)
              else if (
                city && 
                region && 
                isCityMatch(number.locality, city) &&
                isRegionMatch(number.region, region)
              ) {
                exactMatches.push(number);
              }
              // Check if just the city matches
              else if (
                city && 
                isCityMatch(number.locality, city)
              ) {
                cityMatches.push(number);
              } 
              // Check if just the region matches (region match)
              else if (
                region && 
                isRegionMatch(number.region, region)
              ) {
                regionMatches.push(number);
              } 
              // Special case for Alberta "CA" numbers with Calgary postal codes (T2*, T3*)
              else if (
                region && 
                region.toLowerCase().includes('alberta') &&
                number.postalCode && 
                (number.postalCode.startsWith('T2') || number.postalCode.startsWith('T3'))
              ) {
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
              Postal code matches: ${postalMatches.length}
              City matches: ${cityMatches.length}
              Region matches: ${regionMatches.length}
              Other numbers: ${otherNumbers.length}`);
            
            // Combine the arrays with priority order
            const sortedNumbers = [...exactMatches, ...postalMatches, ...cityMatches, ...regionMatches, ...otherNumbers];
            
            return res.status(200).json({
              success: true,
              availableNumbers: sortedNumbers,
              filterStats: {
                exactMatches: exactMatches.length,
                postalMatches: postalMatches.length,
                cityMatches: cityMatches.length,
                regionMatches: regionMatches.length,
                otherNumbers: otherNumbers.length,
                requestedCity: city,
                requestedRegion: region,
                requestedPostal: postalCode
              }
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
    const numbers: PhoneNumberData[] = availableNumbers.map(number => {
      // For Canadian provinces, add the abbreviation if available
      let regionDisplay = number.region;
      if (isoCountryCode === 'CA' && number.region) {
        const provinceAbbr = getProvinceAbbreviation(normalizeRegionName(number.region));
        if (provinceAbbr) {
          regionDisplay = `${number.region} (${provinceAbbr})`;
        }
      }
      
      return {
        phoneNumber: number.phoneNumber,
        friendlyName: number.friendlyName,
        locality: number.locality,
        region: regionDisplay,
        postalCode: number.postalCode,
        capabilities: number.capabilities
      };
    });

    // Sort the phone numbers to prioritize the requested region and city
    if (numbers.length > 0) {
      // First, categorize numbers by location relevance
      const exactMatches: PhoneNumberData[] = [];
      const postalMatches: PhoneNumberData[] = [];
      const cityMatches: PhoneNumberData[] = [];
      const regionMatches: PhoneNumberData[] = [];
      const otherNumbers: PhoneNumberData[] = [];
      
      // Process each number
      numbers.forEach(number => {
        // Check if this number matches postal code
        if (postalCode && postalCodeMatches(number.postalCode, postalCode)) {
          // If it also matches city and region, it's an exact match
          if (
            city && 
            region && 
            isCityMatch(number.locality, city) &&
            isRegionMatch(number.region, region)
          ) {
            exactMatches.push(number);
          } else {
            postalMatches.push(number);
          }
        }
        // Check if this number matches both city and region (exact match)
        else if (
          city && 
          region && 
          isCityMatch(number.locality, city) &&
          isRegionMatch(number.region, region)
        ) {
          exactMatches.push(number);
        }
        // Check if just the city matches
        else if (
          city && 
          isCityMatch(number.locality, city)
        ) {
          cityMatches.push(number);
        } 
        // Check if just the region matches (region match)
        else if (
          region && 
          isRegionMatch(number.region, region)
        ) {
          regionMatches.push(number);
        } 
        // Special case for Alberta "CA" numbers with Calgary postal codes (T2*, T3*)
        else if (
          region && 
          region.toLowerCase().includes('alberta') &&
          number.postalCode && 
          (number.postalCode.startsWith('T2') || number.postalCode.startsWith('T3'))
        ) {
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
        Postal code matches: ${postalMatches.length}
        City matches: ${cityMatches.length}
        Region matches: ${regionMatches.length}
        Other numbers: ${otherNumbers.length}`);
      
      // Combine the arrays with priority order
      const sortedNumbers = [...exactMatches, ...postalMatches, ...cityMatches, ...regionMatches, ...otherNumbers];
      
      return res.status(200).json({
        success: true,
        availableNumbers: sortedNumbers,
        filterStats: {
          exactMatches: exactMatches.length,
          postalMatches: postalMatches.length,
          cityMatches: cityMatches.length,
          regionMatches: regionMatches.length,
          otherNumbers: otherNumbers.length,
          requestedCity: city,
          requestedRegion: region,
          requestedPostal: postalCode
        }
      });
    }

    // If we get here, we have no numbers to return
    return res.status(200).json({
      success: true,
      availableNumbers: [],
      message: 'Refreshing phone number inventory. Please try again in a moment.',
      suggestion: `Available phone numbers change frequently. ${city ? `Try broadening your search beyond ${city}.` : region ? `Try a different location in ${region}.` : 'Try a different location.'}`
    });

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
      
      // Check for network-related errors
      if (error.message.includes('Network') || 
          error.message.includes('ENOTFOUND') ||
          error.message.includes('ETIMEDOUT') ||
          error.message.includes('ECONNREFUSED')) {
        console.error('NETWORK ERROR DETECTED: This appears to be a connectivity issue.');
        
        // Add environment info
        console.error('Environment info:');
        console.error('  - NODE_ENV:', process.env.NODE_ENV);
        console.error('  - VERCEL_ENV:', process.env.VERCEL_ENV);
        console.error('  - VERCEL_REGION:', process.env.VERCEL_REGION);
        
        // Log DNS info
        try {
          const { networkInterfaces } = require('os');
          console.error('Network interfaces:', JSON.stringify(networkInterfaces()));
        } catch (netError) {
          console.error('Could not log network interfaces:', netError);
        }
        
        // Return a user-friendly message for network issues
        return res.status(503).json({
          error: 'Network connectivity issue',
          message: 'We are having trouble connecting to our phone provider. Please try again in a few minutes.',
          retryable: true
        });
      }
      
      // Check for Axios-specific errors
      if (axios.isAxiosError(error)) {
        console.error('Axios error detected:');
        console.error('  - Request URL:', error.config?.url);
        console.error('  - Request method:', error.config?.method);
        console.error('  - Response status:', error.response?.status);
        console.error('  - Response data:', error.response?.data);
        
        // Log request and response details
        if (error.request) {
          console.error('  - Request details:', {
            host: error.request._currentUrl,
            path: error.request.path,
            method: error.request.method,
          });
        }
      }
      
      // Check for Twilio-specific errors
      if (error.name === 'TwilioError' || 
          error.name === 'RestException' ||
          (typeof error === 'object' && error !== null && 'code' in error && 'moreInfo' in error)) {
        console.error('Twilio API error detected:');
        console.error('  - Error code:', (error as any).code);
        console.error('  - More info:', (error as any).moreInfo);
        console.error('  - Status:', (error as any).status);
        console.error('  - Details:', (error as any).details);
        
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
      // Add more diagnostic info
      timestamp: new Date().toISOString(),
      env: process.env.NODE_ENV,
      requestId: req.headers['x-request-id'] || 'unknown'
    });
  }
} 