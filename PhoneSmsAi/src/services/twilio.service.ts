import twilio from 'twilio';

const accountSid = process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID;
const authToken = process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN;

if (!accountSid || !authToken) {
  throw new Error('Missing Twilio credentials');
}

export const twilioClient = twilio(accountSid, authToken);

export const sendSMS = async (to: string, body: string) => {
  try {
    const message = await twilioClient.messages.create({
      body,
      to,
      from: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER, // You'll need to add this to .env
    });
    
    return message;
  } catch (error) {
    console.error('Error sending SMS:', error);
    throw error;
  }
};

export const testTwilioSetup = async () => {
  try {
    const response = await fetch('https://phone-sms-qmhon7rt9-humgts-projects.vercel.app/api/sms/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: process.env.EXPO_PUBLIC_TWILIO_TEST_PHONE_NUMBER, // Add this to .env
      }),
    });

    const data = await response.json();
    return data.success;
  } catch (error) {
    console.error('Error testing Twilio:', error);
    throw error;
  }
}; 