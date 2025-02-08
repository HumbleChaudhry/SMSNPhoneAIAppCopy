import { supabase } from '../../lib/supabase';
import { useCompanyStore } from '../../stores/CompanyStore';

export interface SendMessageParams {
  to: string;
  body: string;
  templateId?: string;
  scheduledFor?: Date;
}

export const sendMessage = async ({ to, body, templateId, scheduledFor }: SendMessageParams) => {
  try {
    // Get current company from store
    const company = useCompanyStore.getState().company;
    if (!company?.id) throw new Error('Please set up your company profile first');

    const response = await fetch('https://phone-sms-m9vflbf37-humgts-projects.vercel.app/api/sms/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to,
        body,
      }),
    });

    const data = await response.json();

    if (data.success) {
      // Log the message in our database
      const { error } = await supabase.from('messages').insert({
        to_number: to,
        from_number: process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER,
        body,
        direction: 'outbound',
        template_id: templateId,
        scheduled_for: scheduledFor?.toISOString(),
        twilio_sid: data.messageId,
        status: 'sent',
        company_id: company.id,
      });

      if (error) throw error;
    }

    return data;
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
}; 