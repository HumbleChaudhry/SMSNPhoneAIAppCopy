import express from 'express';
import { handleMessageStatus, logIncomingMessage } from '../services/twilio-webhook.service';

const app = express();
app.use(express.json());

// Webhook endpoint for message status updates
app.post('/webhook/message-status', async (req, res) => {
  try {
    await handleMessageStatus(req.body);
    res.status(200).send('OK');
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).send('Error processing webhook');
  }
});

// Webhook endpoint for incoming messages
app.post('/webhook/incoming-message', async (req, res) => {
  try {
    await logIncomingMessage(req.body);
    res.status(200).send('OK');
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).send('Error processing webhook');
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
}); 