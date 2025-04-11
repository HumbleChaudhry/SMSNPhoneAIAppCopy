import { useMessageStore } from '../src/stores/MessageStore';

/**
 * Preloads messages in the background
 * This function is called during app startup to ensure messages are loaded in the background
 */
export async function preloadMessages(): Promise<void> {
  try {
    // Get the message store's fetch function
    const fetchMessages = useMessageStore.getState().fetchMessages;
    
    // Preload messages with default parameters
    await fetchMessages();
    
    console.log('Messages preloaded successfully');
  } catch (error) {
    console.error('Error preloading messages:', error);
    throw error;
  }
} 