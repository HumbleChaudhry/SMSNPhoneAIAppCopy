import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import { supabase } from '../../lib/supabase-api';
import axios from 'axios';
import { LookupAddress } from 'dns';
import https from 'https';

// Add mapping for both dialing codes and ISO codes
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

// Helper to determine if a string is an ISO country code
const isIsoCountryCode = (code: string): boolean => {
  return /^[A-Z]{2}$/.test(code);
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
    console.log('Response headers:', JSON.stringify(secureResponse.headers));
    console.log('Response data preview:', JSON.stringify(secureResponse.data).substring(0, 200));
    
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
      
      if (axios.isAxiosError(relaxedError)) {
        console.error('Axios error details:');
        console.error('  - Request URL:', relaxedError.config?.url);
        console.error('  - Request method:', relaxedError.config?.method);
        console.error('  - Request headers:', JSON.stringify(relaxedError.config?.headers));
        console.error('  - Error code:', relaxedError.code);
        console.error('  - Network error?:', relaxedError.message.includes('Network Error'));
        
        // Log DNS resolution info if it's a network error
        if (relaxedError.code === 'ENOTFOUND' || relaxedError.message.includes('getaddrinfo')) {
          console.error('  - DNS resolution error detected. This could indicate network connectivity or DNS issues.');
        }
        
        // Check for proxy or firewall issues
        if (relaxedError.code === 'ECONNREFUSED') {
          console.error('  - Connection refused. This could indicate a firewall blocking the connection.');
        }
        
        // Check for timeout issues
        if (relaxedError.code === 'ETIMEDOUT' || relaxedError.message.includes('timeout')) {
          console.error('  - Request timed out. This could indicate network latency or service unavailability.');
        }
      }
      
      return false;
    }
  }
}

// Define company data interface to fix type issues
interface CompanyData {
  id?: string;
  name?: string;
  twilio_phone_number?: string;
}

// Define interface for purchased phone number
interface PurchasedPhoneNumber {
  phoneNumber: string;
  sid: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Enhanced request logging
  console.log('=== PURCHASE NUMBER REQUEST RECEIVED ===');
  console.log('Timestamp:', new Date().toISOString());
  console.log('Request method:', req.method);
  console.log('Request URL:', req.url);
  console.log('Request query params:', JSON.stringify(req.query));
  console.log('Request headers:', JSON.stringify(req.headers, null, 2));
  console.log('User agent:', req.headers['user-agent'] || 'Unknown');
  console.log('Request source IP:', req.headers['x-forwarded-for'] || 'Unknown');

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

  // Log the body safely
  console.log('Request body:', {
    ...req.body,
    // Redact sensitive info if present
    userId: req.body.userId ? '[REDACTED]' : undefined,
  });

  // Test connectivity before making API calls
  const isConnected = await testConnectivity();
  if (!isConnected) {
    console.warn('Connectivity test failed - proceeding with caution');
    // Log environment details when connectivity test fails
    console.warn('Environment details:');
    console.warn('  - NODE_ENV:', process.env.NODE_ENV);
    console.warn('  - VERCEL_ENV:', process.env.VERCEL_ENV);
    console.warn('  - VERCEL_REGION:', process.env.VERCEL_REGION);
    console.warn('  - API_URL:', process.env.EXPO_PUBLIC_API_URL || 'Not defined');
  }

  try {
    const { 
      companyId, 
      userId, 
      areaCode = '415', 
      countryCode = 'US',
      countryIsoCode = '',
      specificNumber,
      city,
      region,
      postalCode,
      address,
      callbackUrl,
      deauthorizeUrl
    } = req.body;

    if (!companyId || !userId) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    // Get direct company data to have access to all fields
    const { data: directCompany, error: directCompanyError } = await supabase
      .from('companies')
      .select('id, name, twilio_phone_number')
      .eq('id', companyId)
      .maybeSingle();

    if (directCompanyError) {
      console.error('Error fetching direct company:', directCompanyError);
    } else {
      console.log('Direct company data:', directCompany);
    }

    // Use security definer function to check if company exists
    const { data: company, error: companyError } = await supabase
      .rpc('find_company_by_id', { company_id_param: companyId })
      .single();

    if (companyError || !company) {
      console.error('Error fetching company:', companyError);
      return res.status(404).json({ error: 'Company not found' });
    }

    // Type safety for company
    const companyWithTypeSafety = company as unknown as CompanyData;
    console.log('Found company:', { 
      id: companyWithTypeSafety.id || companyId, 
      name: companyWithTypeSafety.name || 'Unknown'
    });

    // Use directCompany for type-safety with twilio_phone_number field
    const companyData: CompanyData = directCompany || {};
    
    if (companyData.twilio_phone_number) {
      console.log(`Company already has a phone number: ${companyData.twilio_phone_number}`);
      return res.status(200).json({ 
        success: true, 
        message: 'Company already has a phone number', 
        phoneNumber: companyData.twilio_phone_number 
      });
    }

    // Ensure proper credentials are used
    const accountSid = process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE;
    const authToken = process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE;

    // Log credential status (without exposing actual values)
    console.log(`Twilio credentials available: AccountSID=${!!accountSid}, AuthToken=${!!authToken}`);
    console.log(`Environment check: NODE_ENV=${process.env.NODE_ENV}, VERCEL_ENV=${process.env.VERCEL_ENV}`);

    if (!accountSid || !authToken) {
      console.error('Twilio credentials missing');
      return res.status(500).json({ error: 'Twilio credentials missing' });
    }

    // Initialize Twilio client
    const twilioClient = twilio(accountSid, authToken);

    // Try to geocode the address if provided
    let geocodedLocation: any = null;
    if (address) {
      try {
        const geocodeResponse = await geocodeAddress(address);
        if (geocodeResponse) {
          geocodedLocation = geocodeResponse;
          console.log('Successfully geocoded address:', geocodedLocation);
        }
      } catch (geocodeError) {
        console.error('Error geocoding address:', geocodeError);
        // Continue with the original data if geocoding fails
      }
    }

    // Use geocoded location data if available
    const locationData = {
      city: geocodedLocation?.city || city,
      region: geocodedLocation?.region || region,
      postalCode: geocodedLocation?.postalCode || postalCode,
      country: geocodedLocation?.country || undefined
    };

    // Determine the ISO country code
    let isoCountryCode;
    
    // If geocoded country is available, prioritize it
    if (geocodedLocation?.country && isIsoCountryCode(geocodedLocation.country)) {
      isoCountryCode = geocodedLocation.country.toUpperCase();
      console.log(`Using geocoded ISO country code: ${isoCountryCode}`);
    }
    // If explicit ISO code provided, use it
    else if (countryIsoCode && isIsoCountryCode(countryIsoCode)) {
      isoCountryCode = countryIsoCode.toUpperCase();
    } 
    // Special handling for North America (US/Canada)
    else if (countryCode === '1') {
      // For now, default to US for North American numbers
      // This will be more sophisticated in the future
      isoCountryCode = 'US';
      
      // Check for Canadian provinces which indicates this is a Canadian number
      if (locationData.region && ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 
                    'Newfoundland and Labrador', 'Nova Scotia', 'Ontario', 
                    'Prince Edward Island', 'Quebec', 'Saskatchewan'].includes(locationData.region)) {
        isoCountryCode = 'CA';
        console.log('Canadian province detected in purchase request, setting country to CA');
      }
    }
    // Otherwise look up in map or default to the code itself
    else {
      isoCountryCode = countryCodeMap[countryCode] || countryCode;
    }
    
    console.log(`Using ISO country code: ${isoCountryCode} for input code: ${countryCode}, iso code: ${countryIsoCode}`);

    let phoneNumberToPurchase: string | undefined;

    // Try alternative direct API approach first if a specific number is not provided
    if (!specificNumber) {
      console.log('=== FINDING AVAILABLE NUMBERS VIA DIRECT API ===');
      console.log('Trying direct API approach to find available numbers');
      try {
        // Build direct API URL to Twilio's REST API
        const twilioBaseUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/AvailablePhoneNumbers/${isoCountryCode}/Local.json`;
        
        // Create search params
        const params = new URLSearchParams();
        if (areaCode) params.append('AreaCode', areaCode);
        
        // Add location parameters
        if (locationData.city) params.append('InLocality', locationData.city);
        if (locationData.region) params.append('InRegion', locationData.region);
        if (locationData.postalCode) params.append('InPostalCode', locationData.postalCode);
        
        params.append('SmsEnabled', 'true');
        params.append('Limit', '1');
        
        console.log(`Making direct API call to: ${twilioBaseUrl}`);
        console.log('Request parameters:', params.toString());
        console.log('Authentication: Using AccountSid (credentials available:', !!accountSid, !!authToken, ')');
        
        const startTime = Date.now();
        const response = await axios.get(`${twilioBaseUrl}?${params.toString()}`, {
          auth: {
            username: accountSid,
            password: authToken
          },
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'PhoneSmsAiApp/1.0',
            'X-Debug-Request-ID': `debug-${Date.now()}`
          },
          timeout: 10000,
          httpsAgent
        });
        const endTime = Date.now();
        
        console.log(`Direct API response status: ${response.status}`);
        console.log(`API call duration: ${endTime - startTime}ms`);
        console.log('API response headers:', JSON.stringify(response.headers));
        console.log('API response data preview:', JSON.stringify(response.data).substring(0, 500));
        
        if (response.data && response.data.available_phone_numbers && response.data.available_phone_numbers.length > 0) {
          phoneNumberToPurchase = response.data.available_phone_numbers[0].phone_number;
          console.log(`Found available number via direct API: ${phoneNumberToPurchase}`);
        } else {
          // If no number found with city+region, try with just region
          if (locationData.city && locationData.region) {
            console.log('No numbers found with city+region, trying with just region');
            
            const regionParams = new URLSearchParams();
            if (locationData.region) regionParams.append('InRegion', locationData.region);
            regionParams.append('SmsEnabled', 'true');
            regionParams.append('Limit', '1');
            
            const regionResponse = await axios.get(`${twilioBaseUrl}?${regionParams.toString()}`, {
              auth: {
                username: accountSid,
                password: authToken
              },
              headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'PhoneSmsAiApp/1.0',
                'X-Debug-Request-ID': `debug-${Date.now()}`
              },
              timeout: 10000,
              httpsAgent
            });
            
            if (regionResponse.data && 
                regionResponse.data.available_phone_numbers && 
                regionResponse.data.available_phone_numbers.length > 0) {
              phoneNumberToPurchase = regionResponse.data.available_phone_numbers[0].phone_number;
              console.log(`Found number with region-only search: ${phoneNumberToPurchase}`);
            }
          }
          
          // If still no number, try toll-free as fallback
          if (!phoneNumberToPurchase) {
            console.log('No numbers found with region search, trying toll-free');
            
            const tollFreeUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/AvailablePhoneNumbers/${isoCountryCode}/TollFree.json`;
            const tollFreeParams = new URLSearchParams();
            tollFreeParams.append('SmsEnabled', 'true');
            tollFreeParams.append('Limit', '1');
            
            const tollFreeResponse = await axios.get(`${tollFreeUrl}?${tollFreeParams.toString()}`, {
              auth: {
                username: accountSid,
                password: authToken
              },
              headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'PhoneSmsAiApp/1.0',
                'X-Debug-Request-ID': `debug-${Date.now()}`
              },
              timeout: 10000,
              httpsAgent
            });
            
            if (tollFreeResponse.data && 
                tollFreeResponse.data.available_phone_numbers && 
                tollFreeResponse.data.available_phone_numbers.length > 0) {
              phoneNumberToPurchase = tollFreeResponse.data.available_phone_numbers[0].phone_number;
              console.log(`Found toll-free number via direct API: ${phoneNumberToPurchase}`);
            }
          }
        }
      } catch (directApiError) {
        console.error('=== DIRECT API ERROR ===');
        console.error('Direct API approach failed:');
        
        if (axios.isAxiosError(directApiError)) {
          console.error('Axios error details:');
          console.error('  - Request URL:', directApiError.config?.url);
          console.error('  - Request method:', directApiError.config?.method);
          console.error('  - Request headers:', JSON.stringify(directApiError.config?.headers));
          console.error('  - Error code:', directApiError.code);
          console.error('  - Network error?:', directApiError.message.includes('Network Error'));
          console.error('  - Response status:', directApiError.response?.status);
          console.error('  - Response data:', JSON.stringify(directApiError.response?.data));
        } else if (directApiError instanceof Error) {
          console.error('  - Error name:', directApiError.name);
          console.error('  - Error message:', directApiError.message);
          console.error('  - Error stack:', directApiError.stack);
        } else {
          console.error('  - Unknown error type:', directApiError);
        }
      }
    }

    if (specificNumber) {
      // User has selected a specific number to purchase
      phoneNumberToPurchase = specificNumber;
      console.log(`Using specific number provided by user: ${phoneNumberToPurchase}`);
    } else if (!phoneNumberToPurchase) {
      // If no number found through direct API methods, return an error
      return res.status(404).json({ 
        error: 'No available phone numbers found',
        message: `We couldn't find any available phone numbers matching your criteria. Please try searching for a number again with different location information.`
      });
    }

    let purchasedNumber: PurchasedPhoneNumber | undefined;
    let usedDirectApi = false;

    try {
      console.log('=== ATTEMPTING DIRECT API PURCHASE ===');
      console.log('Trying direct API approach for purchasing');
      const purchaseUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/IncomingPhoneNumbers.json`;
      
      // Log the URL and parameters we're using
      console.log('Purchase URL:', purchaseUrl);
      console.log('Phone number to purchase:', phoneNumberToPurchase);
      console.log('SMS URL:', `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/incoming-message`);
      console.log('Status callback URL:', `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/message-status`);
      
      const purchaseParams = new URLSearchParams();
      purchaseParams.append('PhoneNumber', phoneNumberToPurchase);
      purchaseParams.append('SmsUrl', `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/incoming-message`);
      purchaseParams.append('StatusCallback', `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/message-status`);
      
      console.log('Request parameters:', purchaseParams.toString());
      
      // Test network connectivity to Twilio before making the purchase request
      console.log('Testing network connectivity to Twilio before purchase...');
      try {
        const pingResponse = await axios.get('https://api.twilio.com/2010-04-01/', {
          auth: {
            username: accountSid,
            password: authToken
          },
          headers: {
            'User-Agent': 'PhoneSmsAiApp/1.0',
            'X-Debug-Request-ID': `debug-${Date.now()}`
          },
          timeout: 5000,
          validateStatus: () => true // Accept any status code for debugging
        });
        console.log('Ping test result:', {
          status: pingResponse.status,
          statusText: pingResponse.statusText,
          dataPreview: JSON.stringify(pingResponse.data).substring(0, 100)
        });
      } catch (pingError) {
        console.error('Ping test failed:', pingError instanceof Error ? pingError.message : pingError);
      }
      
      const startTime = Date.now();
      console.log('Starting purchase request at:', new Date().toISOString());
      
      // Add a trace log for the request
      try {
        const { exec } = require('child_process');
        exec('traceroute -n -w 1 -q 1 api.twilio.com', (error: Error | null, stdout: string, stderr: string) => {
          console.log('Traceroute before purchase:');
          if (error) {
            console.log('Traceroute failed:', error);
            return;
          }
          console.log(stdout || stderr);
        });
      } catch (traceError) {
        console.log('Failed to run traceroute:', traceError);
      }
      
      const purchaseResponse = await axios.post(purchaseUrl, purchaseParams.toString(), {
        auth: {
          username: accountSid,
          password: authToken
        },
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'PhoneSmsAiApp/1.0',
          'X-Debug-Request-ID': `debug-${Date.now()}`
        },
        timeout: 15000,
        validateStatus: () => true, // Accept any status code for debugging
        httpsAgent
      });
      const endTime = Date.now();
      
      console.log(`Direct API purchase response status: ${purchaseResponse.status}`);
      console.log(`API call duration: ${endTime - startTime}ms`);
      console.log('Response status text:', purchaseResponse.statusText);
      console.log('API response headers:', JSON.stringify(purchaseResponse.headers));
      console.log('API response data preview:', JSON.stringify(purchaseResponse.data).substring(0, 500));
      
      if (purchaseResponse.data && purchaseResponse.data.sid) {
        usedDirectApi = true;
        purchasedNumber = {
          phoneNumber: purchaseResponse.data.phone_number,
          sid: purchaseResponse.data.sid
        };
        console.log(`Successfully purchased number via direct API: ${purchasedNumber.phoneNumber} (SID: ${purchasedNumber.sid})`);
      } else {
        console.log('Direct API purchase response did not include SID. Will fall back to SDK.');
      }
    } catch (directPurchaseError) {
      console.error('=== DIRECT PURCHASE API ERROR ===');
      console.error('Direct API purchase failed:');
      
      if (axios.isAxiosError(directPurchaseError)) {
        console.error('Axios error details:');
        console.error('  - Request URL:', directPurchaseError.config?.url);
        console.error('  - Request method:', directPurchaseError.config?.method);
        console.error('  - Request headers:', JSON.stringify(directPurchaseError.config?.headers));
        console.error('  - Request data:', directPurchaseError.config?.data);
        console.error('  - Error code:', directPurchaseError.code);
        console.error('  - Network error?:', directPurchaseError.message.includes('Network Error'));
        console.error('  - Response status:', directPurchaseError.response?.status);
        console.error('  - Response data:', JSON.stringify(directPurchaseError.response?.data));
        
        // Log specific network errors
        if (directPurchaseError.code === 'ENOTFOUND') {
          console.error('  - DNS lookup failed - check your network connection and the hostname');
        } else if (directPurchaseError.code === 'ECONNREFUSED') {
          console.error('  - Connection refused - server may be down or firewall blocking');
        } else if (directPurchaseError.code === 'ETIMEDOUT') {
          console.error('  - Request timed out - server may be slow or network issue');
        }
        
        // Check for specific Twilio error codes in response data
        if (directPurchaseError.response?.data) {
          const twilioData = directPurchaseError.response.data;
          if (twilioData.code) {
            console.error('  - Twilio error code:', twilioData.code);
            console.error('  - Twilio error message:', twilioData.message);
            console.error('  - Twilio error more info:', twilioData.more_info);
          }
        }
      } else if (directPurchaseError instanceof Error) {
        console.error('  - Error name:', directPurchaseError.name);
        console.error('  - Error message:', directPurchaseError.message);
        console.error('  - Error stack:', directPurchaseError.stack);
      } else {
        console.error('  - Unknown error type:', directPurchaseError);
      }
      
      console.log('Falling back to Twilio SDK for purchase');
    }
    
    // If direct API failed, use the SDK
    if (!usedDirectApi) {
      console.log('=== ATTEMPTING PURCHASE VIA TWILIO SDK ===');
      try {
        purchasedNumber = await twilioClient.incomingPhoneNumbers
          .create({
            phoneNumber: phoneNumberToPurchase,
            smsUrl: `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/incoming-message`,
            // Add status callback URL for delivery receipts
            statusCallback: `${process.env.EXPO_PUBLIC_API_URL || 'https://www.clientcomm.app'}/api/webhook/message-status`,
          });

        console.log(`Successfully purchased number via SDK: ${purchasedNumber.phoneNumber} (SID: ${purchasedNumber.sid})`);
      } catch (sdkError) {
        console.error('=== TWILIO SDK PURCHASE ERROR ===');
        console.error('SDK purchase attempt failed:');
        
        if (sdkError instanceof Error) {
          console.error('Error name:', sdkError.name);
          console.error('Error message:', sdkError.message);
          console.error('Error stack:', sdkError.stack);
          
          // Check for Twilio-specific errors
          if (sdkError.name === 'TwilioError' || 
              sdkError.name === 'RestException' ||
              (typeof sdkError === 'object' && sdkError !== null && 'code' in sdkError)) {
            console.error('Twilio API error detected:');
            console.error('  - Error code:', (sdkError as any).code);
            console.error('  - More info:', (sdkError as any).moreInfo);
            console.error('  - Status:', (sdkError as any).status);
          }
        }
        
        throw new Error('Both direct API and SDK methods failed to purchase the phone number');
      }
    }

    if (!purchasedNumber) {
      throw new Error('Failed to purchase phone number - both direct API and SDK methods failed');
    }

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
      console.log(`Updated company ${companyId} with phone number ${purchasedNumber.phoneNumber}`);
    }

    // Record the number change
    try {
      const { error: recordError } = await supabase
        .from('phone_number_changes')
        .insert({
          company_id: companyId,
          user_id: userId,
          phone_number: purchasedNumber.phoneNumber,
          action: 'purchase'
        });

      if (recordError) {
        console.error('Error recording phone number change:', recordError);
        // Don't fail the operation if we can't record the change
      } else {
        console.log('Successfully recorded phone number change');
      }
    } catch (recordErr) {
      console.error('Exception recording phone number change:', recordErr);
    }

    return res.status(200).json({
      success: true,
      phoneNumber: purchasedNumber.phoneNumber,
      sid: purchasedNumber.sid
    });
  } catch (error) {
    console.error('=== ERROR PROCESSING PURCHASE REQUEST ===');
    console.error('Timestamp:', new Date().toISOString());
    console.error('Error purchasing phone number:');
    
    // Log request details for context
    console.error('Request details when error occurred:');
    console.error('  - Method:', req.method);
    console.error('  - URL:', req.url);
    console.error('  - Query:', JSON.stringify(req.query));
    console.error('  - Body:', JSON.stringify(req.body, (key, value) => 
      key === 'userId' ? '[REDACTED]' : value
    ));
    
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
        console.error('  - API_URL:', process.env.EXPO_PUBLIC_API_URL || 'Not defined');
        
        // Log DNS info
        try {
          const { networkInterfaces } = require('os');
          console.error('Network interfaces:', JSON.stringify(networkInterfaces()));
        } catch (netError) {
          console.error('Could not log network interfaces:', netError);
        }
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
      }
    }
    
    return res.status(500).json({ 
      error: 'Failed to purchase phone number',
      details: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      // Add more diagnostic info
      timestamp: new Date().toISOString(),
      env: process.env.NODE_ENV,
      requestId: req.headers['x-request-id'] || 'unknown'
    });
  }
} 