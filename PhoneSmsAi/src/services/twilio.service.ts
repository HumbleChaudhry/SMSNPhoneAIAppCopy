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
  companyId: string,
  areaCode?: string,
  countryCode: string = '1'
): Promise<{
  success: boolean;
  availableNumbers?: Array<{
    phoneNumber: string;
    friendlyName: string;
    locality?: string;
    region?: string;
  }>;
  existingNumber?: string;
  error?: string;
}> => {
  try {
    // Get current user to validate
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

    console.log('Searching for Twilio numbers:', { companyId, areaCode, countryCode });
    
    // Use the API_URL from environment variables or fallback to the default
    const apiUrl = API_URL || 'https://www.clientcomm.app';
    
    const response = await fetch(`${apiUrl}/api/twilio/available-numbers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        companyId,
        userId: user.id,
        areaCode,
        countryCode,
        // Include callback URL for Twilio authorization if needed
        callbackUrl: TWILIO_CALLBACK_URL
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
      
      console.error('API Error Response for number search:', {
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
      availableNumbers: data.availableNumbers,
      existingNumber: data.existingNumber
    };
  } catch (error) {
    console.error('Failed to get available Twilio numbers:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error searching for numbers'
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

    console.log('Purchasing Twilio number for company:', companyId);
    
    // Use the API_URL from environment variables or fallback to the default
    const apiUrl = API_URL || 'https://www.clientcomm.app';
    
    const response = await fetch(`${apiUrl}/api/twilio/purchase-number`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        companyId,
        userId: user.id,
        areaCode,
        countryCode,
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