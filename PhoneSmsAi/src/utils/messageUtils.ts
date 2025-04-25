import { supabase } from '../../lib/supabase';

/**
 * Associates messages with a client by updating client_id field in messages
 * for any messages with matching phone numbers but no client_id.
 * 
 * @param clientId The ID of the client to associate messages with
 * @returns The number of messages updated
 */
export const associateMessagesWithClient = async (clientId: string): Promise<number> => {
  try {
    // Call the database function to associate messages with this client
    const { data, error } = await supabase
      .rpc('associate_messages_with_client', { client_id_param: clientId });
      
    if (error) {
      console.error('Error associating messages with client:', error);
      throw error;
    }
    
    // The function returns the number of updated messages
    return data || 0;
  } catch (error) {
    console.error('Error in associateMessagesWithClient:', error);
    return 0;
  }
}; 