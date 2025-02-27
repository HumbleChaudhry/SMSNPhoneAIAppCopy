import { supabase } from '../../lib/supabase';
import { EXPO_PUBLIC_API_URL } from '@env';
import { CloudAIService } from '../../api/ai/cloudAI';
import { MessageContext } from './ai/messageTypes';
import { useCompanyStore } from '../stores/CompanyStore';

const API_URL = EXPO_PUBLIC_API_URL || 'https://phone-sms-ai.vercel.app';

interface SendMessageParams {
  content: string;
  clientIds: string[];
}

class MessageService {
  private aiService: CloudAIService;

  constructor() {
    this.aiService = new CloudAIService();
  }

  async handleIncomingMessage(message: string, context: MessageContext) {
    try {
      // First analyze if AI can handle it
      const analysis = await this.aiService.analyzeIntent(message, context);

      if (!analysis.needsHuman) {
        // AI can handle it - generate and send response
        const response = await this.aiService.generateResponse(message, context);
        
        await this.sendMessage({
          content: response,
          clientIds: [context.clientId]
        });
        
        return { handled: true, response };
      }

      // Mark message as needing human attention
      await supabase
        .from('messages')
        .update({ needs_human: true })
        .eq('client_id', context.clientId)
        .eq('body', message);

      return { handled: false, reason: 'Needs human attention' };
    } catch (error) {
      console.error('Error handling message:', error);
      return { handled: false, reason: 'Error processing message' };
    }
  }

  async sendMessage({ content, clientIds }: SendMessageParams) {
    try {
      console.log('Sending message:', { content, clientIds });
      // Limit content length to 160 characters (standard SMS length)
      const limitedContent = content.slice(0, 160);
      
      // Get current company
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Get client details for phone number
      const { data: client, error: clientError } = await supabase
        .from('clients')
        .select('phone, company_id')
        .eq('id', clientIds[0])
        .single();

      if (clientError || !client?.phone) {
        throw new Error('Client phone not found');
      }

      // Store message as pending with company_id
      const { error: messageError } = await supabase.from('messages').insert({
        body: limitedContent,
        client_id: clientIds[0],
        company_id: client.company_id,
        status: 'pending',
        direction: 'outbound',
      });

      if (messageError) throw messageError;

      // Log the exact request we're about to send
      const requestData = {
        to: client.phone,
        body: limitedContent
      };
      console.log('Sending to API:', requestData);

      const response = await fetch(`${API_URL}/api/sms/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(requestData)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.log('🔍 Detailed Twilio Response:', {
          status: response.status,
          headers: Object.fromEntries(response.headers.entries()),
          body: errorText,
        });

        // Parse the error properly
        try {
          const errorData = JSON.parse(errorText);
          if (errorData.error?.includes('exceeded the null daily messages limit')) {
            // Log Twilio account info
            const twilioAccountInfo = await fetch(`${API_URL}/api/sms/account-info`);
            const accountData = await twilioAccountInfo.json();
            console.log('📊 Twilio Account Status:', accountData);
            
            throw new Error(`Message limit issue: ${JSON.stringify(errorData)}`);
          }
        } catch (e) {
          console.error('Error parsing response:', e);
        }
        
        throw new Error(`API error: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      console.log('API Response:', data);

      // Update message status to sent
      if (data.success) {
        const updateData: any = { 
          status: 'sent'
        };
        
        // Only include message_id if it exists in the response
        if (data.messageId) {
          updateData.message_id = data.messageId;
        }

        const { error: updateError } = await supabase
          .from('messages')
          .update(updateData)
          .eq('client_id', clientIds[0])
          .eq('body', limitedContent);

        if (updateError) {
          // Log but don't throw - message was still sent successfully
          console.warn('Error updating message status:', updateError);
        }
      }

      return data;
    } catch (error) {
      // Add user-friendly error message
      const errorMessage = error instanceof Error ? error.message : 'Failed to send message';
      alert(errorMessage); // Show to user
      throw error;
    }
  }
}

export const messageService = new MessageService(); 