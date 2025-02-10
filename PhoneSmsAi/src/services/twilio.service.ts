export const testTwilioSetup = async () => {
  try {
    const phoneNumber = process.env.EXPO_PUBLIC_TWILIO_TEST_PHONE_NUMBER;
    if (!phoneNumber) {
      throw new Error('Test phone number not configured');
    }

    // Add more detailed logging
    console.log('Environment variables:', {
      testNumber: process.env.EXPO_PUBLIC_TWILIO_TEST_PHONE_NUMBER,
      twilioNumber: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
    });

    console.log('Sending test to:', phoneNumber);

    const requestBody = JSON.stringify({
      to: phoneNumber,
      body: "This is a test message from SMSnPhoneAI setup verification." // Explicit test message
    });
    
    console.log('Request body:', requestBody);

    const response = await fetch('https://phone-sms-m9vflbf37-humgts-projects.vercel.app/api/sms/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: requestBody,
    });

    // Log full response for debugging
    console.log('Response status:', response.status);
    console.log('Response headers:', response.headers);

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      console.error('Non-JSON response:', text);
      throw new Error(`Server returned non-JSON response (${response.status}): ${text.substring(0, 100)}...`);
    }

    const data = await response.json();
    console.log('Response data:', data);
    return data.success;
  } catch (error) {
    console.error('Full error details:', error);
    throw error;
  }
}; 