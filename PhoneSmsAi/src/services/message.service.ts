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

interface SendMessageProps {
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

  async sendMessage({ content, clientIds }: SendMessageProps) {
    try {
      // First check if client exists
      if (!clientIds?.length) {
        throw new Error('No clients specified');
      }
      
      const clientId = clientIds[0]; // Just use the first client ID
      
      // Call the RPC function we created in migration
      const { data, error } = await supabase
        .rpc('api_send_message', {
          p_body: content,
          p_client_id: clientId
        });
        
      if (error) throw new Error(`Failed to send message: ${error.message}`);
      
      // If we got here, message was sent successfully
      return data || { 
        id: 'temp-' + Date.now(),
        body: content,
        client_id: clientId,
        direction: 'outbound',
        status: 'sent',
        created_at: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error in messageService.sendMessage:', error);
      throw error;
    }
  }
}

export const messageService = new MessageService(); 