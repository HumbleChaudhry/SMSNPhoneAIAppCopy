import { Twilio } from 'twilio';

export const twilioClient = new Twilio(
  process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID!,
  process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN!
); 