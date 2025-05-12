import { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../../lib/supabase-api';
import { Expo, ExpoPushMessage } from 'expo-server-sdk';

// Create a new Expo SDK client
const expo = new Expo();

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    // Only allow GET requests for testing
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const title = 'Test Client: Needs Human Attention';
    const body = 'This is a test human attention notification';
    const data = {
      clientId: 'test-client-id',
      needsHumanAttention: true,
      companyId: 'test-company-id',
      test: true
    };

    console.log('Sending test push notification:', { title, body, data });

    // Get all push tokens from the database
    const { data: pushTokens, error } = await supabase
      .from('push_tokens')
      .select('token, user_id')
      .eq('active', true);

    if (error) {
      console.error('Error fetching push tokens:', error);
      return res.status(500).json({ error: 'Failed to fetch push tokens' });
    }

    if (!pushTokens || pushTokens.length === 0) {
      console.log('No active push tokens found');
      return res.status(200).json({ message: 'No active push tokens found' });
    }

    // Create the messages to send
    const messages: ExpoPushMessage[] = [];
    
    for (const tokenRecord of pushTokens) {
      // Check that the token is valid
      if (!Expo.isExpoPushToken(tokenRecord.token)) {
        console.error(`Invalid Expo push token: ${tokenRecord.token}`);
        continue;
      }

      // Create a message for this token
      messages.push({
        to: tokenRecord.token,
        sound: 'default',
        title,
        body,
        data: {
          ...data,
          timestamp: new Date().toISOString(),
        },
        priority: 'high',
      });
    }

    // Send the messages
    const chunks = expo.chunkPushNotifications(messages);
    const tickets = [];

    for (const chunk of chunks) {
      try {
        const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
        console.log('Push notification sent:', ticketChunk);
      } catch (error) {
        console.error('Error sending push notification chunk:', error);
      }
    }

    return res.status(200).json({ 
      success: true, 
      message: `Sent ${tickets.length} test push notifications`,
      tokens: pushTokens.length
    });
  } catch (error) {
    console.error('Error sending test push notification:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
} 