import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );

  if (!process.env.TWILIO_ACCOUNT_SID) {
    throw new Error('TWILIO_ACCOUNT_SID is not set');
  }

  try {
    const account = await client.api.accounts(process.env.TWILIO_ACCOUNT_SID!).fetch();
    const usage = await client.usage.records.today.list();
    
    res.json({
      status: account.status,
      type: account.type,
      usageToday: usage,
    });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
} 