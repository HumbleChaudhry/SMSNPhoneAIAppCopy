// Remove direct Twilio import which causes issues in React Native
// import { Twilio } from 'twilio';

import { EXPO_PUBLIC_API_URL } from '@env';

// API endpoint that will handle SMS sending server-side
const API_URL = EXPO_PUBLIC_API_URL || 'https://phone-sms-ai.vercel.app';

// SMS client implementation that uses fetch instead of the Twilio SDK
export const twilioClient = {
  messages: {
    create: async ({ body, from, to }: { body: string; from: string; to: string }) => {
      try {
        console.log('Sending SMS via API:', { to, from, bodyLength: body.length });
        
        const response = await fetch(`${API_URL}/api/webhook/send-sms`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify({ 
            to, 
            from, 
            body,
            // Add a simple API key for minimal security
            apiKey: process.env.EXPO_PUBLIC_TWILIO_API_KEY || 'default-key'
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`SMS API Error: ${response.status} ${errorText}`);
        }

        const data = await response.json();
        return {
          sid: data.sid || 'mock-sid',
          status: data.status || 'sent',
          body: data.body || body
        };
      } catch (error) {
        console.error('Error sending SMS:', error);
        throw error;
      }
    }
  }
}; 