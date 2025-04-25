import twilio from 'twilio';

export function validateTwilioWebhook(req) {
  // Skip validation in development
  if (process.env.NODE_ENV === 'development') {
    return true;
  }

  const twilioSignature = req.headers['x-twilio-signature'];
  
  // Get the full URL that Twilio used to make the request
  const url = `${process.env.EXPO_PUBLIC_API_URL}/api/webhook/incoming-message`;

  // Create Twilio client for validation
  const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );

  console.log('Validating Twilio request:', {
    signature: twilioSignature,
    url,
    // Log partial credentials for debugging
    accountSid: process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE?.substring(0, 4) + '...',
    authToken: process.env.TWILIO_AUTH_TOKEN?.substring(0, 4) + '...'
  });

  try {
    return client.validateRequest(
      twilioSignature,
      url,
      req.body
    );
  } catch (error) {
    console.error('Twilio validation error:', error);
    return false;
  }
} 