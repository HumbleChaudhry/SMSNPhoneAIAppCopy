import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  console.log('=== MESSAGE STATUS WEBHOOK ===');
  console.log('Body:', req.body);

  // Validate Twilio signature
  const twilioSignature = req.headers['x-twilio-signature'];
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const url = process.env.VERCEL_URL 
    ? `https://${process.env.VERCEL_URL}/api/webhook/message-status`
    : 'https://phone-sms-ai.vercel.app/api/webhook/message-status';

  const isValid = twilio.validateRequest(
    authToken!,
    twilioSignature as string,
    url,
    req.body
  );

  if (!isValid) {
    console.error('Invalid Twilio signature');
    return res.status(401).json({ error: 'Invalid signature' });
  }

  try {
    const { MessageSid, MessageStatus } = req.body;

    console.log('Message status update:', {
      messageId: MessageSid,
      status: MessageStatus
    });

    // Here you could update your database with the message status

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Status Webhook Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
} 