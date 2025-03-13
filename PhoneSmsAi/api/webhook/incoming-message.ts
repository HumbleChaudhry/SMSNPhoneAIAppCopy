import { VercelRequest, VercelResponse } from '@vercel/node';
import twilio from 'twilio';
import getRawBody from 'raw-body';
import querystring from 'querystring';
import { supabase } from '../../lib/supabase-api';
import { CloudAIService } from '../ai/cloudAI';
import { MessageContext } from '../../src/services/ai/messageTypes';
import { EmbeddingService } from '../../src/services/embeddings';

// Disable Vercel's automatic body parsing
export const config = {
  api: {
    bodyParser: false,
  },
};

// Add type for new client
interface NewClient {
  id: string;
  name: string;
  company_id: string;
  phone: string;
  status: string;
  chat_theme: {
    headerBackground: string;
    bubbleOutgoing: string;
    bubbleIncoming: string;
    textOutgoing: string;
    textIncoming: string;
    background: string;
  };
  normalized_phone: string;
}

// Add type for Twilio webhook body
interface TwilioWebhookBody {
  From: string;
  To: string;
  Body: string;
  MessageSid: string;
  SmsStatus: string;
  [key: string]: string | undefined;  // Allow other Twilio fields
}

// Add interface for client data
interface ClientData {
  id: string;
  name?: string;
  company_id: string;
}

// Add helper function at the top
function normalizePhoneNumber(phone: string): string {
  // Remove all non-digits
  const digits = phone.replace(/\D/g, '');
  
  // If it's a 10-digit number starting with 4 (no country code)
  if (digits.length === 10) {
    return `+1${digits}`;
  }
  
  // If it's an 11-digit number starting with 1
  if (digits.length === 11 && digits.startsWith('1')) {
    return `+${digits}`;
  }
  
  // If it already has + prefix
  if (phone.startsWith('+')) {
    return phone;
  }
  
  return `+${digits}`; // Add + prefix if not present
}

function analyzeClientTone(messages: string): 'professional' | 'friendly' | 'casual' {
  const casualMarkers = /hey|yo|sup|yeah|nah|gonna|cuh|bro|man|whip|gon|let's|!+/i;
  const formalMarkers = /hello|please|kindly|would you|could you|sincerely|regards/i;
  
  // If message has multiple exclamation marks or slang, it's definitely casual
  if (messages.includes('!') || casualMarkers.test(messages)) return 'casual';
  if (formalMarkers.test(messages)) return 'professional';
  return 'friendly';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  console.log('=== INCOMING MESSAGE WEBHOOK ===');

  // Get the raw body as a string
  let rawBody: string;
  try {
    rawBody = await getRawBody(req, { encoding: 'utf8' });
  } catch (error) {
    console.error('Error reading raw body:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
  
  console.log('Raw body:', rawBody);

  // Parse the raw body into an object with proper typing
  const parsedBody = querystring.parse(rawBody) as unknown as TwilioWebhookBody;
  console.log('Parsed body:', parsedBody);

  // Validate that this is a genuine Twilio request
  const twilioSignature = req.headers['x-twilio-signature'] as string;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  
  // Make sure that this URL exactly matches what's in your Twilio console
  const url = 'https://phone-sms-ai.vercel.app/api/webhook/incoming-message';

  // Convert parsedBody to a plain object (satisfies TS and ensures no prototype issues)
  const params = { ...parsedBody };

  const isValid = twilio.validateRequest(
    authToken!,
    twilioSignature,
    url,
    params
  );

  if (!isValid) {
    console.error('Invalid Twilio signature');
    return res.status(401).json({ error: 'Invalid signature' });
  }

  try {
    const { From: from, Body: body, MessageSid: messageId } = parsedBody;
    
    if (!from || !body || !messageId) {
      throw new Error('Missing required fields from Twilio webhook');
    }

    // Check for duplicate first
    const { data: existingMessage } = await supabase
      .from('messages')
      .select('id')
      .eq('message_id', messageId)
      .single();

    if (existingMessage) {
      console.log('Duplicate message received, skipping');
      return res.status(200).send('<Response></Response>');
    }

    // Get or create client
    let clientData: ClientData;
    
    const { data: existingClient } = await supabase
      .from('clients')
      .select('id, name, company_id')
      .eq('phone', from)
      .single();

    if (existingClient) {
      clientData = existingClient;
    } else {
      // Create new client
      const { data: company } = await supabase
        .from('companies')
        .select('id')
        .eq('status', 'active')
        .limit(1)
        .single();

      if (!company) {
        throw new Error('No active company found');
      }

      const { data: newClient, error: createError } = await supabase
        .from('clients')
        .insert({
          phone: from,
          company_id: company.id,
          status: 'active',
          name: 'New Client',
        })
        .select('id, name, company_id')
        .single();

      if (createError || !newClient) {
        throw new Error('Failed to create client');
      }

      clientData = newClient;
    }

    // Create message in database
    const { data: newMessage, error: messageError } = await supabase
      .from('messages')
      .insert({
        body,
        client_id: clientData.id,
        company_id: clientData.company_id,
        direction: 'inbound',
        message_id: messageId,
        status: 'received',
        from_number: from,
      })
      .select('id')
      .single();

    if (messageError || !newMessage) {
      throw new Error('Failed to create message');
    }

    // Get client preferences with a dedicated query focused just on preferences
    const { data: clientPreferences, error: prefError } = await supabase
      .from('clients')
      .select('preferences')
      .eq('id', clientData.id)
      .single();

    // Log the preferences for debugging
    console.log('Client preferences:', clientPreferences);

    // Check if AI auto-response is explicitly disabled
    // Default to enabled (true) if not set
    const aiAutoResponseEnabled = 
      clientPreferences?.preferences?.aiAutoResponseEnabled !== false;

    // If AI auto-response is disabled, skip AI generation
    if (!aiAutoResponseEnabled) {
      console.log(`AI auto-response disabled for client ${clientData.id}, skipping AI generation`);
      
      // Send acknowledgment and return
      res.setHeader('Content-Type', 'text/xml');
      res.send('<Response></Response>');
      return;
    }

    // Continue with AI response generation
    // Get company data with knowledge and address
    const { data: company, error: companyError } = await supabase
      .from('companies')
      .select('*')
      .eq('id', clientData.company_id)
      .single();

    // Debug logs
    console.log('Company ID:', clientData.company_id);
    console.log('Company Query Error:', companyError);
    console.log('Company Data:', company);

    if (!company) {
      throw new Error(`Company not found for ID: ${clientData.company_id}`);
    }

    // Create embedding service
    const embeddingService = new EmbeddingService();
    const relevantKnowledge = await embeddingService.similaritySearch(body, clientData.company_id);

    // Get last 10 messages for context
    const { data: messageHistory } = await supabase
      .from('messages')
      .select('body, direction, created_at')
      .eq('client_id', clientData.id)
      .order('created_at', { ascending: false })
      .limit(10);

    // Analyze client's tone from their messages
    const clientMessages = messageHistory
      ?.map(m => m.body)
      .filter((msg): msg is string => !!msg)
      .join(' ') || '';

    const clientTone = analyzeClientTone(clientMessages);

    // Create context with ALL company info
    const context: MessageContext = {
      clientId: clientData.id,
      clientName: clientData.name || 'Unknown',
      companyId: clientData.company_id,
      companyKnowledge: {
        // Company basics
        name: company.name,
        phone: company.phone,
        email: company.email,
        address: company.address,
        
        // Business details
        about: company.about || '',
        business_hours: company.business_hours,
        
        // Services and areas
        services: company.services || [],
        service_areas: company.service_areas || [],
        
        // Knowledge base
        faqs: company.knowledge?.faqs || [],
        
        // Dynamic knowledge from embeddings
        relevantChunks: relevantKnowledge || []
      },
      timeOfDay: new Date().getHours() < 12 ? 'morning' : 
                 new Date().getHours() < 17 ? 'afternoon' : 'evening',
      lastMessage: body,
      messageHistory: messageHistory || [],
      clientTone
    };

    // Create AI service and generate response
    const aiService = new CloudAIService();
    const aiResult = await aiService.generateResponse(body, context);

    if (aiResult) {
      // Store and send AI response
      await supabase
        .from('messages')
        .insert({
          body: aiResult.response,
          from_number: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
          to_number: from,
          direction: 'outbound',
          status: 'pending',
          client_id: clientData.id,
          company_id: clientData.company_id,
          is_ai_response: true
        });

      // Send via Twilio
      const twilioClient = twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      );

      // Update tone if it changed
      if (aiResult.newTone) {
        await supabase
          .from('companies')
          .update({ 
            knowledge: {
              ...company,
              tone: aiResult.newTone
            }
          })
          .eq('id', context.companyId);
      }

      // Send the response
      const twilioResponse = await twilioClient.messages.create({
        body: aiResult.response,
        from: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
        to: from
      });

      console.log(`Twilio message sent: ${twilioResponse.body}, ${twilioResponse.sid}`);

      // Update message status after successful send
      await supabase
        .from('messages')
        .update({ status: 'sent' })
        .eq('id', newMessage.id);

    }

    // Send acknowledgment
    res.setHeader('Content-Type', 'text/xml');
    res.send('<Response></Response>');
  } catch (error) {
    console.error('Webhook Error:', error);
    res.status(500).json({ error: error.message });
  }
}