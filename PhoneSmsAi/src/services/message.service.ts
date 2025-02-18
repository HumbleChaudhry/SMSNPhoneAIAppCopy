import { supabase } from '../../lib/supabase';
import { EXPO_PUBLIC_API_URL } from '@env';

const API_URL = EXPO_PUBLIC_API_URL || 'https://phone-sms-ai.vercel.app';

interface SendMessageParams {
  content: string;
  clientIds: string[];
}

export const messageService = {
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
        console.error('API Error Response:', {
          status: response.status,
          statusText: response.statusText,
          body: errorText
        });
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
      console.error('Message Service Error:', {
        error,
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined,
        content,
        clientIds
      });
      throw error;
    }
  },
}; 