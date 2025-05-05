import { EXPO_PUBLIC_API_URL } from '@env';
import { supabase } from '../../lib/supabase';
import axios from 'axios';

const API_URL = EXPO_PUBLIC_API_URL || 'https://phone-sms-ai.vercel.app';

// Add these constants at the top of the file
const TWILIO_CALLBACK_URL = 'https://www.clientcomm.app/api/twilio/callback';
const TWILIO_DEAUTHORIZE_URL = 'https://www.clientcomm.app/api/twilio/deauthorize';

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

export const sendSMS = async (to: string, body: string) => {
  try {
    // First call debug endpoint
    console.log('Calling debug endpoint...');
    try {
      const debugResponse = await fetch(`${API_URL}/api/webhook/debug`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          to,
          body,
          debug: true
        }),
      });

      const debugData = await debugResponse.json();
      console.log('Debug Response:', debugData);
    } catch (debugError) {
      // Don't fail if debug endpoint fails
      console.warn('Debug endpoint error (non-fatal):', debugError);
    }

    // Then proceed with actual SMS
    console.log('SENDING EXACT MESSAGE:', {
      body,
      to,
      timestamp: new Date().toISOString()
    });

    const response = await fetch(`${API_URL}/api/webhook/send-sms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        to,
        body,
        source: 'direct_send',
        apiKey: process.env.EXPO_PUBLIC_TWILIO_API_KEY || 'default-key'
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('API Error Response:', {
        status: response.status,
        statusText: response.statusText,
        body: errorText
      });
      throw new Error(`API error: ${response.status} ${errorText}`);
    }

    let data;
    const contentType = response.headers.get('content-type');
    
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      const text = await response.text();
      data = { text };
    }
    
    return {
      success: true,
      ...data
    };
  } catch (error) {
    console.error('Failed to send SMS:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error sending SMS'
    };
  }
};

// Add testTwilioSetup function using fetch API instead of direct Twilio SDK
export const testTwilioSetup = async (): Promise<boolean> => {
  try {
    // Test message content
    const testMessage = `Test message from Phone SMS AI app: ${new Date().toLocaleTimeString()}`;
    
    // Use the test phone number from environment variables
    const testPhone = process.env.EXPO_PUBLIC_TWILIO_TEST_PHONE_NUMBER;
    
    if (!testPhone) {
      throw new Error('Test phone number not configured in environment variables');
    }
    
    console.log('Testing Twilio setup with:', {
      phone: testPhone,
      message: testMessage
    });
    
    // Use our sendSMS function which now uses the server-side API endpoint
    const result = await sendSMS(testPhone, testMessage);
    
    return result && result.success;
  } catch (error) {
    console.error('Twilio setup test failed:', error);
    throw error;
  }
};

// Geocode an address to extract location components
export const geocodeAddress = async (address: string): Promise<{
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

// Get available Twilio numbers for a company
export const getAvailableTwilioNumbers = async (
  areaCode?: string,
  countryCode: string = '1',
  location?: {
    city?: string;
    region?: string;
    postalCode?: string;
    address?: string;
  }
): Promise<{
  success: boolean;
  availableNumbers?: Array<{
    phoneNumber: string;
    friendlyName: string;
    locality?: string;
    region?: string;
    postalCode?: string;
    capabilities?: any;
    matchType?: 'exact' | 'region' | 'other' | 'postal' | 'city';
  }>;
  error?: string;
  message?: string;
  suggestion?: string;
  retryable?: boolean;
  place?: any;
  locationStats?: {
    exactMatches: number;
    regionMatches: number;
    otherNumbers: number;
    cityMatches?: number;
  };
}> => {
  try {
    // If we have an address, prioritize geocoding it to get accurate location info
    if (location?.address) {
      console.log(`Geocoding address: "${location.address}" to extract location details`);
      
      try {
        const geocodedLocation = await geocodeAddress(location.address);
        
        // Use geocoded location data for our search
        countryCode = geocodedLocation.country || countryCode;
        
        // Update location data with geocoded information
        location = {
          ...location,
          city: geocodedLocation.city || location.city,
          region: geocodedLocation.region || location.region,
          postalCode: geocodedLocation.postalCode || location.postalCode
        };
        
        // If we have area codes from our lookup table and no areaCode was specified,
        // we'll try the first area code from the table
        if (!areaCode && geocodedLocation.areaCodes && geocodedLocation.areaCodes.length > 0) {
          areaCode = geocodedLocation.areaCodes[0].toString();
          console.log(`Using area code ${areaCode} from location lookup table`);
        }
        
        console.log('Using geocoded location data:', {
          countryCode,
          city: location.city,
          region: location.region,
          postalCode: location.postalCode,
          areaCode
        });
      } catch (geocodeError) {
        console.error('Error during geocoding:', geocodeError);
        // Continue with the original location data if geocoding fails
      }
    }
    
    // Construct the query parameters exactly as expected by Twilio API
    const queryParams = new URLSearchParams();
    
    // Add location parameters
    if (areaCode) {
      queryParams.append('areaCode', areaCode);
      console.log(`Adding areaCode: ${areaCode}`);
    }
    
    if (location?.city) {
      queryParams.append('city', location.city);
      console.log(`Adding city: ${location.city}`);
    }
    
    if (location?.region) {
      queryParams.append('region', location.region);
      console.log(`Adding region: ${location.region}`);
    }
    
    if (location?.postalCode) {
      queryParams.append('postalCode', location.postalCode);
      console.log(`Adding postalCode: ${location.postalCode}`);
    }
    
    // Country code (e.g., 1 for US/Canada)
    if (countryCode) {
      queryParams.append('countryCode', countryCode);
      console.log(`Adding countryCode: ${countryCode}`);
    }
    
    // Use 'true' string for boolean values as expected by API
    queryParams.append('excludeTollFree', 'true');
    
    // Use the absolute URL with API_URL instead of a relative path
    const url = `${API_URL}/api/twilio/available-numbers?${queryParams.toString()}`;
    console.log('Calling Twilio API with URL:', url);
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (!response.ok) {
      console.error('Error from Twilio numbers API:', data);
      return {
        success: false,
        error: data.error || 'Failed to fetch available numbers',
        message: data.message || 'Unable to retrieve phone numbers at this time.',
        retryable: data.retryable
      };
    }
    
    if (data.success && data.availableNumbers) {
      console.log(`Received ${data.availableNumbers.length} phone numbers from API`);
      
      // Log statistics if available
      if (data.filterStats) {
        console.log('Number categorization stats:', data.filterStats);
      }
      
      return {
        success: true,
        availableNumbers: data.availableNumbers,
        message: data.message,
        suggestion: data.suggestion,
        locationStats: data.filterStats,
        place: {
          country: countryCode,
          region: location?.region,
          city: location?.city,
          postalCode: location?.postalCode
        }
      };
    }
    
    // Handle successful API response with no numbers
    return {
      success: true,
      availableNumbers: [],
      message: data.message || 'No phone numbers available for this location.',
      suggestion: data.suggestion,
      place: {
        country: countryCode,
        region: location?.region,
        city: location?.city,
        postalCode: location?.postalCode
      }
    };
  } catch (error) {
    console.error('Error fetching Twilio numbers:', error);
    
    // Provide meaningful error based on type
    const errorMessage = error instanceof Error 
      ? error.message
      : 'Failed to fetch available phone numbers';
    
    return {
      success: false,
      error: errorMessage,
      message: 'Unable to retrieve phone numbers. Please try again later.'
    };
  }
};

// Purchase and assign a Twilio number to a company
export const purchaseTwilioNumber = async (
  companyId: string, 
  areaCode?: string,
  countryCode: string = '1',
  specificNumber?: string
): Promise<{
  success: boolean;
  phoneNumber?: string;
  error?: string;
}> => {
  try {
    // Get current user to validate
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Determine if countryCode is a dial code or ISO code
    const isDialCode = /^\d+$/.test(countryCode);
    const dialCode = isDialCode ? countryCode : '1'; // Default to 1 if it's an ISO code
    const isoCode = isDialCode ? '' : countryCode.toUpperCase();

    console.log('Purchasing Twilio number for company:', companyId);
    console.log('Purchase parameters:', {
      companyId,
      userId: user.id,
      areaCode,
      dialCode,
      isoCode,
      specificNumber: specificNumber ? 'Specific number provided' : 'No specific number'
    });
    
    // Use the API_URL from environment variables or fallback to the default
    const apiUrl = API_URL || 'https://www.clientcomm.app';
    const purchaseUrl = `${apiUrl}/api/twilio/purchase-number`;
    
    console.log('Making purchase request to:', purchaseUrl);
    
    const response = await fetch(purchaseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        companyId,
        userId: user.id,
        areaCode,
        countryCode: dialCode,
        countryIsoCode: isoCode,
        specificNumber,
        // Include callback and deauthorize URLs for Twilio
        callbackUrl: TWILIO_CALLBACK_URL,
        deauthorizeUrl: TWILIO_DEAUTHORIZE_URL
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage;
      
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.error || errorJson.message || errorText;
      } catch {
        errorMessage = errorText;
      }
      
      console.error('API Error Response for number purchase:', {
        status: response.status,
        statusText: response.statusText,
        error: errorMessage
      });
      
      return {
        success: false,
        error: errorMessage
      };
    }

    const data = await response.json();
    console.log('Successfully purchased number:', data.phoneNumber);
    
    return {
      success: true,
      phoneNumber: data.phoneNumber
    };
  } catch (error) {
    console.error('Failed to purchase Twilio number:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error purchasing number'
    };
  }
};

// Release a company's Twilio number
export const releaseTwilioNumber = async (
  companyId: string
): Promise<{
  success: boolean;
  error?: string;
}> => {
  try {
    // Get current user to validate
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

    console.log('Releasing Twilio number for company:', companyId);
    
    // Use the API_URL from environment variables or fallback to the default
    const apiUrl = API_URL || 'https://www.clientcomm.app';
    
    const response = await fetch(`${apiUrl}/api/twilio/release-number`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        companyId,
        userId: user.id
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage;
      
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.error || errorJson.message || errorText;
      } catch {
        errorMessage = errorText;
      }
      
      console.error('API Error Response for number release:', {
        status: response.status,
        statusText: response.statusText,
        error: errorMessage
      });
      
      return {
        success: false,
        error: errorMessage
      };
    }

    const data = await response.json();
    return {
      success: true
    };
  } catch (error) {
    console.error('Failed to release Twilio number:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error releasing number'
    };
  }
};

// Make a voice call to a phone number
export const makeVoiceCall = async (
  to: string,
  from?: string,
  companyId?: string
): Promise<{
  success: boolean;
  callSid?: string;
  error?: string;
}> => {
  try {
    // Get current user to validate
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

    console.log('Initiating voice call to:', to);
    
    // Use the API_URL from environment variables or fallback to the default
    const apiUrl = API_URL || 'https://www.clientcomm.app';
    
    const response = await fetch(`${apiUrl}/api/twilio/call-service?action=voice-call`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        to,
        from,
        userId: user.id,
        companyId,
        source: 'app'
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage;
      
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.error || errorJson.message || errorText;
      } catch {
        errorMessage = errorText;
      }
      
      console.error('API Error Response for voice call:', {
        status: response.status,
        statusText: response.statusText,
        error: errorMessage
      });
      
      return {
        success: false,
        error: errorMessage
      };
    }

    const data = await response.json();
    return {
      success: true,
      callSid: data.callSid
    };
  } catch (error) {
    console.error('Failed to initiate voice call:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error initiating call'
    };
  }
};

// End an active call
export const endCall = async (callSid: string): Promise<{
  success: boolean;
  error?: string;
}> => {
  try {
    // Get current user to validate
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

    console.log('Ending call with SID:', callSid);
    
    // Use the API_URL from environment variables or fallback to the default
    const apiUrl = API_URL || 'https://www.clientcomm.app';
    
    const response = await fetch(`${apiUrl}/api/twilio/call-service?action=end-call`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        callSid,
        userId: user.id
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage;
      
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.error || errorJson.message || errorText;
      } catch {
        errorMessage = errorText;
      }
      
      console.error('API Error Response for ending call:', {
        status: response.status,
        statusText: response.statusText,
        error: errorMessage
      });
      
      return {
        success: false,
        error: errorMessage
      };
    }

    const data = await response.json();
    return {
      success: true
    };
  } catch (error) {
    console.error('Failed to end call:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error ending call'
    };
  }
};

// Get call status
export const getCallStatus = async (callSid: string): Promise<{
  success: boolean;
  status?: string;
  participants?: any[];
  error?: string;
}> => {
  try {
    // Use the API_URL from environment variables or fallback to the default
    const apiUrl = API_URL || 'https://www.clientcomm.app';
    
    const response = await fetch(`${apiUrl}/api/twilio/call-service?action=status&callSid=${callSid}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage;
      
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.error || errorJson.message || errorText;
      } catch {
        errorMessage = errorText;
      }
      
      return {
        success: false,
        error: errorMessage
      };
    }

    const data = await response.json();
    return {
      success: true,
      status: data.status,
      participants: data.participants
    };
  } catch (error) {
    console.error('Failed to get call status:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error getting call status'
    };
  }
};

// Mute/unmute call
export const muteCall = async (callSid: string, muted: boolean): Promise<{
  success: boolean;
  error?: string;
}> => {
  try {
    // Use the API_URL from environment variables or fallback to the default
    const apiUrl = API_URL || 'https://www.clientcomm.app';
    
    const response = await fetch(`${apiUrl}/api/twilio/call-service?action=mute-call`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        callSid,
        muted
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage;
      
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.error || errorJson.message || errorText;
      } catch {
        errorMessage = errorText;
      }
      
      return {
        success: false,
        error: errorMessage
      };
    }

    return {
      success: true
    };
  } catch (error) {
    console.error('Failed to mute/unmute call:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error controlling call audio'
    };
  }
};

// Add participant to call (conference)
export const addParticipant = async (
  callSid: string, 
  participantNumber: string
): Promise<{
  success: boolean;
  participantSid?: string;
  error?: string;
}> => {
  try {
    // Use the API_URL from environment variables or fallback to the default
    const apiUrl = API_URL || 'https://www.clientcomm.app';
    
    const response = await fetch(`${apiUrl}/api/twilio/call-service?action=add-participant`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        callSid,
        participantNumber
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage;
      
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.error || errorJson.message || errorText;
      } catch {
        errorMessage = errorText;
      }
      
      return {
        success: false,
        error: errorMessage
      };
    }

    const data = await response.json();
    return {
      success: true,
      participantSid: data.participantSid
    };
  } catch (error) {
    console.error('Failed to add participant to call:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error adding participant'
    };
  }
}; 