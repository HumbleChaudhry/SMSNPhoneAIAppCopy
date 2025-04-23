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
  is_ai_response?: boolean;
  intent?: string;
  messageType?: string;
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
        const aiResponse = await this.aiService.generateResponse(message, context);
        
        // Extract the response string from the AIResponse object
        const responseText = typeof aiResponse === 'object' ? aiResponse.response : aiResponse;
        const intent = typeof aiResponse === 'object' ? aiResponse.intent : 'auto';
        const messageType = typeof aiResponse === 'object' ? aiResponse.messageType : 'normal';
        
        if (context.clientId) {
          await this.sendMessage({
            content: responseText,
            clientIds: [context.clientId],
            is_ai_response: true,
            intent: intent,
            messageType: messageType
          });
        }
        
        return { handled: true, response: responseText };
      }

      // Mark message as needing human attention
      if (context.clientId) {
        await supabase
          .from('messages')
          .update({ needs_human: true })
          .eq('client_id', context.clientId)
          .eq('body', message);
      }

      return { handled: false, reason: 'Needs human attention' };
    } catch (error) {
      console.error('Error handling message:', error);
      return { handled: false, reason: 'Error processing message' };
    }
  }

  async sendMessage({ content, clientIds, is_ai_response, intent, messageType }: SendMessageProps) {
    try {
      // First check if client exists
      if (!clientIds?.length) {
        throw new Error('No clients specified');
      }
      
      const clientId = clientIds[0]; // Just use the first client ID
      
      // Try API endpoint first (more reliable method)
      try {
        console.log('Sending message via API endpoint');
        const response = await fetch(`${API_URL}/api/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            body: content,
            client_id: clientId,
            is_ai_response: is_ai_response || false,
            intent: intent || 'auto',
            messageType: messageType || 'normal'
          }),
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          console.error('API endpoint error:', errorData);
          throw new Error(`API error: ${errorData.error || response.statusText}`);
        }
        
        const data = await response.json();
        console.log('Message sent successfully via API endpoint', data);
        return data;
      } catch (apiError) {
        console.error('Failed to send via API endpoint, trying RPC fallback:', apiError);
        
        // Fallback to RPC function if API fails
        const { data, error } = await supabase
          .rpc('api_send_message', {
            p_body: content,
            p_client_id: clientId
          });
          
        if (error) throw new Error(`Failed to send message: ${error.message}`);
        
        console.log('Message sent successfully via RPC fallback', data);
        // If we got here, message was sent successfully
        return data || { 
          id: 'temp-' + Date.now(),
          body: content,
          client_id: clientId,
          direction: 'outbound',
          status: 'sent',
          created_at: new Date().toISOString()
        };
      }
    } catch (error) {
      console.error('Error in messageService.sendMessage:', error);
      throw error;
    }
  }
}

export const messageService = new MessageService(); 