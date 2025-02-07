import { VercelRequest, VercelResponse } from '@vercel/node';
import { handleMessageStatus } from '../../src/services/twilio-webhook.service';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    await handleMessageStatus(req.body);
    res.status(200).json({ message: 'OK' });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ message: 'Error processing webhook' });
  }
} 