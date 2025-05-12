import { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../../lib/supabase-api';
import { Expo, ExpoPushMessage } from 'expo-server-sdk';

// Create a new Expo SDK client
const expo = new Expo();

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    // Only allow POST requests
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { title, body, data } = req.body;

    // Validate required fields
    if (!title || !body) {
      return res.status(400).json({ error: 'Missing required fields: title and body' });
    }

    console.log('Sending push notification:', { title, body, data });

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
      message: `Sent ${tickets.length} push notifications` 
    });
  } catch (error) {
    console.error('Error sending push notification:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
} 