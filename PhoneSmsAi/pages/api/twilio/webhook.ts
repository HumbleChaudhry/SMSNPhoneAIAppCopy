import { supabase } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method === 'POST') {
    try {
      const { 
        From, 
        To, 
        Body, 
        MessageSid,
        MessageStatus, // Twilio delivery status
        ErrorCode,     // Twilio error code if failed
        ErrorMessage   // Error message if failed
      } = req.body;

      if (MessageStatus) {
        // Handle status update
        const status = MessageStatus === 'delivered' ? 'delivered' 
          : MessageStatus === 'failed' ? 'failed'
          : MessageStatus === 'sent' ? 'sent'
          : 'sending';

        const { error } = await supabase
          .from('messages')
          .update({ 
            status,
            error: ErrorMessage,
            metadata: {
              twilioSid: MessageSid,
              errorCode: ErrorCode,
              errorMessage: ErrorMessage
            }
          })
          .eq('message_id', MessageSid);

        if (error) throw error;
      } else {
        // Handle new incoming message
        const { error } = await supabase
          .from('messages')
          .insert({
            content: Body,
            from: From,
            to: To,
            message_id: MessageSid,
            direction: 'inbound',
            status: 'delivered',
            client_id: From,
          });

        if (error) throw error;
      }

      res.status(200).send('OK');
    } catch (error) {
      console.error('Webhook error:', error);
      res.status(500).json({ error: error.message });
    }
  } else {
    res.setHeader('Allow', ['POST']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
} 