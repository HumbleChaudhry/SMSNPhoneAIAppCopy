import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );

  if (!process.env.TWILIO_ACCOUNT_SID) {
    return res.status(500).json({ error: 'TWILIO_ACCOUNT_SID is not set' });
  }

  try {
    const account = await client.api.accounts(process.env.TWILIO_ACCOUNT_SID!).fetch();
    const usage = await client.usage.records.today.list();
    
    return res.status(200).json({
      status: account.status,
      type: account.type,
      usageToday: usage,
    });
  } catch (error) {
    return res.status(500).json({ error: String(error) });
  }
} 