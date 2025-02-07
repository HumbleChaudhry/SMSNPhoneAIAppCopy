export const testTwilioSetup = async () => {
  try {
    // Use the production URL from your Vercel deployment
    const response = await fetch('https://phone-sms-pda4jw9zv-humgts-projects.vercel.app/api/sms/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        to: process.env.EXPO_PUBLIC_TWILIO_TEST_PHONE_NUMBER,
      }),
    });

    // Check if response is JSON
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      // Log the actual response for debugging
      const text = await response.text();
      console.error('Received non-JSON response:', text);
      throw new Error('Server returned non-JSON response');
    }

    const data = await response.json();
    return data.success;
  } catch (error) {
    console.error('Error testing Twilio:', error);
    throw error;
  }
}; 