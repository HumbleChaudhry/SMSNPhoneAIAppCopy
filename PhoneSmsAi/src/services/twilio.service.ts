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
    // Test sending a message
    const message = await sendSMS(
      process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER!, // Your verified number for testing
      'Test message from SMSnPhoneAI'
    );
    
    console.log('Test message sent:', message.sid);
    return true;
  } catch (error) {
    console.error('Twilio setup test failed:', error);
    return false;
  }
}; 