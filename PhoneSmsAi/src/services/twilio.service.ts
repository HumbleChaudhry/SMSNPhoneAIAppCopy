import { EXPO_PUBLIC_API_URL } from '@env';
import { supabase } from '../../lib/supabase';

const API_URL = EXPO_PUBLIC_API_URL || 'https://phone-sms-ai.vercel.app';

// Add these constants at the top of the file
const TWILIO_CALLBACK_URL = 'https://www.clientcomm.app/api/twilio/callback';
const TWILIO_DEAUTHORIZE_URL = 'https://www.clientcomm.app/api/twilio/deauthorize';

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

// Get available Twilio numbers for a company
export const getAvailableTwilioNumbers = async (
  areaCode?: string,
  countryCode: string = '1',
  location?: {
    city?: string;
    region?: string;
    postalCode?: string;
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
    matchType?: 'exact' | 'region' | 'other'; // Add a match type to indicate relevance
  }>;
  error?: string;
  message?: string;
  suggestion?: string;
  retryable?: boolean;
  locationStats?: { // Add location stats for UI information
    exactMatches: number;
    regionMatches: number;
    otherNumbers: number;
    requestedRegion?: string;
    requestedCity?: string;
  };
}> => {
  try {
    // Determine if countryCode is a dial code or ISO code
    const isDialCode = /^\d+$/.test(countryCode);
    const dialCode = isDialCode ? countryCode : '1'; // Default to 1 if it's an ISO code
    const isoCode = isDialCode ? '' : countryCode.toUpperCase();
    
    // Log the country and location parameters
    console.log('Country selected:', {
      code: countryCode,
      dialCode: `+${dialCode}`,
      name: isoCode || 'Unknown'
    });
    
    if (location) {
      console.log('Starting fetching available numbers for:', {
        city: location.city,
        countryCode: dialCode,
        countryIsoCode: isoCode,
        postalCode: location.postalCode,
        region: location.region
      });
    }
    
    // Build the search parameters
    const searchParams = new URLSearchParams();
    if (areaCode) searchParams.append('areaCode', areaCode);
    
    // Ensure we're properly passing location parameters
    if (location?.city) {
      searchParams.append('city', location.city);
      console.log(`Adding city parameter: ${location.city}`);
    }
    
    if (location?.region) {
      searchParams.append('region', location.region);
      console.log(`Adding region parameter: ${location.region}`);
    }
    
    if (location?.postalCode) searchParams.append('postalCode', location.postalCode);
    
    searchParams.append('countryCode', dialCode);
    if (isoCode) searchParams.append('countryIsoCode', isoCode);
    searchParams.append('excludeTollFree', 'true'); // Explicitly exclude toll-free numbers
    searchParams.append('capabilities', 'SMS,Voice'); // Ensure numbers support both SMS and Voice

    // Fix: Use absolute URL with API_URL instead of relative URL
    const apiUrl = `${API_URL}/api/twilio/available-numbers?${searchParams.toString()}`;
    console.log('Fetching available numbers from:', apiUrl);
    
    // First, let's check if we have internet connectivity
    try {
      console.log('Testing API connectivity...');
      const connectivityTest = await fetch('https://www.google.com', { method: 'HEAD' });
      console.log('Network connectivity test result:', connectivityTest.ok);
      
      // Check API server connectivity
      console.log('Testing connection to API server:', API_URL);
      const apiTest = await fetch(`${API_URL}/api/health-check`, { method: 'HEAD' });
      console.log('API connectivity test:', {
        ok: apiTest.ok,
        status: apiTest.status
      });
    } catch (connectError) {
      console.error('Connectivity test failed:', connectError);
    }
    
    const response = await fetch(apiUrl);
    
    const data = await response.json();

    if (!response.ok) {
      console.error('API returned error:', data);
      return {
        success: false,
        error: data.error || 'Failed to fetch available numbers',
        message: data.message,
        suggestion: data.suggestion,
        retryable: data.retryable
      };
    }

    // Log the successful response 
    const numbersCount = data.availableNumbers?.length || 0;
    console.log('Successfully fetched available numbers:', numbersCount);
    
    // If there are results, log a sample for debugging
    if (numbersCount > 0) {
      const sample = data.availableNumbers[0];
      console.log('Sample number:', {
        phoneNumber: sample.phoneNumber,
        region: sample.region,
        locality: sample.locality
      });
    }
    
    // Create a type for the phone number
    type PhoneNumberWithMatch = {
      phoneNumber: string;
      friendlyName: string;
      locality?: string;
      region?: string;
      postalCode?: string;
      capabilities?: any;
      matchType?: 'exact' | 'region' | 'other';
    };
    
    // Process and sort the numbers based on location relevance
    let availableNumbers = (data.availableNumbers || data.numbers || []) as PhoneNumberWithMatch[];
    let locationStats = {
      exactMatches: 0,
      regionMatches: 0,
      otherNumbers: 0,
      requestedRegion: location?.region,
      requestedCity: location?.city
    };
    
    // Categorize numbers based on region and city
    if (location?.region || location?.city) {
      // Create a copy of the numbers for processing
      availableNumbers = availableNumbers.map((number: PhoneNumberWithMatch) => {
        // Already categorized by server
        if (number.matchType) {
          if (number.matchType === 'exact') locationStats.exactMatches++;
          else if (number.matchType === 'region') locationStats.regionMatches++;
          else locationStats.otherNumbers++;
          return number;
        }
        
        // Need to categorize client-side
        const requestedRegion = location?.region?.toLowerCase().trim();
        const requestedCity = location?.city?.toLowerCase().trim();
        
        // Extract region without any parentheses (like "ON (ON)" -> "ON")
        let regionForMatch = (number.region || '');
        if (regionForMatch.includes('(')) {
          regionForMatch = regionForMatch.split('(')[0].trim();
        }
        regionForMatch = regionForMatch.toLowerCase().trim();
        
        const locality = (number.locality || '').toLowerCase().trim();
        
        // Exact match: both city and region match
        if (requestedCity && requestedRegion && 
            locality === requestedCity && 
            regionForMatch === requestedRegion) {
          locationStats.exactMatches++;
          return { ...number, matchType: 'exact' as const };
        }
        
        // Region match: only region matches
        if (requestedRegion && regionForMatch === requestedRegion) {
          locationStats.regionMatches++;
          return { ...number, matchType: 'region' as const };
        }
        
        // Other
        locationStats.otherNumbers++;
        return { ...number, matchType: 'other' as const };
      });
      
      // Sort numbers by match type
      availableNumbers.sort((a: PhoneNumberWithMatch, b: PhoneNumberWithMatch) => {
        const matchOrder: Record<string, number> = { exact: 0, region: 1, other: 2 };
        return matchOrder[a.matchType || 'other'] - matchOrder[b.matchType || 'other'];
      });
    }
    
    return {
      success: true,
      availableNumbers,
      locationStats
    };
  } catch (error) {
    console.error('Error fetching available numbers:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch available numbers'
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