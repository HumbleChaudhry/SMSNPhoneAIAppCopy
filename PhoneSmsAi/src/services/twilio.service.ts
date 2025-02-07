export const testTwilioSetup = async () => {
  try {
    const response = await fetch('https://phone-sms-qmhon7rt9-humgts-projects.vercel.app/api/sms/send', {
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
      throw new Error('Server returned non-JSON response');
    }

    const data = await response.json();
    return data.success;
  } catch (error) {
    console.error('Error testing Twilio:', error);
    throw error;
  }
}; 