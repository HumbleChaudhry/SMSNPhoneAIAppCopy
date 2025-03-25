import { EXPO_PUBLIC_API_URL } from '@env';

const API_URL = EXPO_PUBLIC_API_URL || 'https://phone-sms-ai.vercel.app';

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
      console.warn('Non-JSON response:', text);
      throw new Error('Invalid response format from server');
    }

    console.log('FULL API RESPONSE:', data);

    return {
      success: data.success,
      messageId: data.messageId,
      sentBody: body,
      status: data.status
    };
  } catch (error) {
    console.error('Error sending SMS:', error);
    throw error;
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