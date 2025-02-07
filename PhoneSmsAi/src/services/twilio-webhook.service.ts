import { supabase } from './supabase';

export const handleMessageStatus = async (statusCallback: any) => {
  const {
    MessageSid,
    MessageStatus,
    To,
    From,
  } = statusCallback;

  try {
    const { error } = await supabase
      .from('messages')
      .update({
        status: MessageStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('twilio_sid', MessageSid);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Error updating message status:', error);
    throw error;
  }
};

export const logIncomingMessage = async (message: any) => {
  const {
    From,
    To,
    Body,
    MessageSid,
  } = message;

  try {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        from: From,
        to: To,
        body: Body,
        twilio_sid: MessageSid,
        direction: 'inbound',
        status: 'received',
      });

    if (error) throw error;

    return data;
  } catch (error) {
    console.error('Error logging incoming message:', error);
    throw error;
  }
}; 