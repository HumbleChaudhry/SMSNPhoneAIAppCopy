import { supabase } from '../../lib/supabase';
import { useCompanyStore } from '../stores/CompanyStore';

interface SendMessageParams {
  content: string;
  clientIds: string[];
}

export const messageService = {
  async sendMessage({ content, clientIds }: SendMessageParams) {
    try {
      // Get current company
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Get company ID from the client's company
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
        content,
        client_id: clientIds[0],
        company_id: client.company_id, // Add company_id from client
        status: 'pending',
        direction: 'outbound',
      });

      if (messageError) throw messageError;

      // Call our Vercel-deployed API endpoint with the phone number
      const response = await fetch('https://phone-sms-m9vflbf37-humgts-projects.vercel.app/api/sms/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          to: client.phone,
          body: content,
        }),
      });

      // Debug the request
      console.log('Sending message request:', {
        to: client.phone,
        body: content,
        requestBody: JSON.stringify({
          to: client.phone,
          body: content,
        })
      });

      const responseText = await response.text();
      console.log('Raw response:', responseText);

      if (!response.ok) {
        console.error('API Error:', responseText);
        throw new Error(`Failed to send message: ${responseText}`);
      }

      try {
        const data = JSON.parse(responseText);
        console.log('API Response:', data);
        return data;
      } catch (error) {
        console.error('Error parsing response:', error);
        throw error;
      }
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  },
}; 