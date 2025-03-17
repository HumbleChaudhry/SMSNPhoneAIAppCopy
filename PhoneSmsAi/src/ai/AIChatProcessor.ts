import { ChatCompletionRequestMessage, Configuration, OpenAIApi } from 'openai';
import { v4 as uuidv4 } from 'uuid';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AISchedulingService from '../services/AISchedulingService';

// Use environment variables
const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

const configuration = new Configuration({
  apiKey: OPENAI_API_KEY,
});

const openai = new OpenAIApi(configuration);

const SYSTEM_PROMPT = `You are an intelligent AI assistant that helps manage SMS messaging for small businesses. 
Your name is TextAI. You must be brief, helpful, and professional in your responses.
Always introduce yourself in your first message to a client.
Never pretend to be a human - if asked, explain that you are an AI assistant.
Don't make things up - if you don't know information, be honest about it.
If a client asks to speak to a human, offer to forward their request to the business owner.
Keep responses under 140 words when possible.`;

const SCHEDULING_PROMPT = `You can also help clients schedule meetings with the business owner. If a client asks about scheduling a meeting or appointment, you can collect the following information:
- Preferred date and time
- Approximate duration (if not specified, assume 30 minutes)
- Purpose of the meeting
- Whether they want a virtual or in-person meeting

After collecting this information, let the client know that you're checking the business calendar for availability. Then you'll provide them with available time slots.
Be helpful but professional about scheduling and never make up availability information.`;

// Add or update the system prompt to include scheduling capabilities
const FULL_SYSTEM_PROMPT = `${SYSTEM_PROMPT}\n\n${SCHEDULING_PROMPT}`;

interface ChatInput {
  sessionId: string;
  clientId: string;
  message: string;
  clientName?: string;
  companyName?: string;
  previousMessages?: ChatCompletionRequestMessage[];
}

interface ChatOutput {
  response: string;
  sessionId: string;
  messages: ChatCompletionRequestMessage[];
}

class AIChatProcessor {
  // Store chat history for each session
  private static sessions: Record<string, ChatCompletionRequestMessage[]> = {};
  
  // Initialize or retrieve a chat session
  private static async getSession(sessionId: string): Promise<ChatCompletionRequestMessage[]> {
    // If session exists in memory, return it
    if (this.sessions[sessionId]) {
      return this.sessions[sessionId];
    }
    
    // Otherwise try to load from AsyncStorage
    try {
      const storedSession = await AsyncStorage.getItem(`ai_chat_session_${sessionId}`);
      if (storedSession) {
        const messages = JSON.parse(storedSession) as ChatCompletionRequestMessage[];
        this.sessions[sessionId] = messages;
        return messages;
      }
    } catch (error) {
      console.error('Error loading chat session from storage:', error);
    }
    
    // Create a new session if none exists
    const systemMessage: ChatCompletionRequestMessage = {
      role: 'system',
      content: FULL_SYSTEM_PROMPT,
    };
    
    this.sessions[sessionId] = [systemMessage];
    return this.sessions[sessionId];
  }
  
  // Save a chat session to persistent storage
  private static async saveSession(sessionId: string, messages: ChatCompletionRequestMessage[]): Promise<void> {
    this.sessions[sessionId] = messages;
    
    try {
      await AsyncStorage.setItem(`ai_chat_session_${sessionId}`, JSON.stringify(messages));
    } catch (error) {
      console.error('Error saving chat session to storage:', error);
    }
  }
  
  // Generate a response for a chat message
  static async generateResponse(input: ChatInput): Promise<ChatOutput> {
    const { sessionId, clientId, message, clientName, companyName, previousMessages } = input;
    
    let contextMessages: ChatCompletionRequestMessage[];
    
    // If specified, use previous messages, otherwise load/create session
    if (previousMessages) {
      contextMessages = [...previousMessages];
    } else {
      contextMessages = await this.getSession(sessionId);
    }
    
    // Enhance system prompt with client and company info if available
    if (clientName || companyName) {
      // Find the system message (usually the first one)
      const systemMessageIndex = contextMessages.findIndex(msg => msg.role === 'system');
      
      if (systemMessageIndex !== -1) {
        let enhancedPrompt = contextMessages[systemMessageIndex].content;
        
        if (clientName && !enhancedPrompt.includes(`client's name is ${clientName}`)) {
          enhancedPrompt += `\nThe client's name is ${clientName}. Please use their name occasionally to personalize the conversation.`;
        }
        
        if (companyName && !enhancedPrompt.includes(`business name is ${companyName}`)) {
          enhancedPrompt += `\nThe business name is ${companyName}. When referring to the business, use this name.`;
        }
        
        contextMessages[systemMessageIndex] = {
          ...contextMessages[systemMessageIndex],
          content: enhancedPrompt
        };
      }
    }
    
    // Add user message to context
    const userMessage: ChatCompletionRequestMessage = {
      role: 'user',
      content: message
    };
    
    contextMessages.push(userMessage);
    
    try {
      // Check if this is a scheduling request
      if (AISchedulingService.isSchedulingRequest(message)) {
        // Let the user know we're processing their request
        const response = await AISchedulingService.handleSchedulingRequest(clientId, message);
        
        // Create the assistant's response
        const assistantMessage: ChatCompletionRequestMessage = {
          role: 'assistant',
          content: response
        };
        
        // Add to context and save
        contextMessages.push(assistantMessage);
        await this.saveSession(sessionId, contextMessages);
        
        return {
          response,
          sessionId,
          messages: contextMessages
        };
      } else {
        // Regular AI chat flow
        // Check token count and prune if needed
        const prunedMessages = this.pruneMessagesToFitTokenLimit(contextMessages);
        
        // Make the API request
        const completion = await openai.createChatCompletion({
          model: 'gpt-3.5-turbo',
          messages: prunedMessages,
          max_tokens: 150,
          temperature: 0.7,
        });
        
        const response = completion.data.choices[0]?.message?.content || "I'm sorry, I couldn't generate a response.";
        
        // Add assistant response to context
        const assistantMessage: ChatCompletionRequestMessage = {
          role: 'assistant',
          content: response
        };
        
        contextMessages.push(assistantMessage);
        
        // Save the updated session
        await this.saveSession(sessionId, contextMessages);
        
        return {
          response,
          sessionId,
          messages: contextMessages
        };
      }
    } catch (error: any) {
      console.error('Error generating AI response:', error);
      
      // Create an error message
      const errorMessage = "I'm sorry, I encountered a technical issue. Please try again in a moment.";
      
      // Add error response to context
      const assistantMessage: ChatCompletionRequestMessage = {
        role: 'assistant',
        content: errorMessage
      };
      
      contextMessages.push(assistantMessage);
      
      // Save the updated session
      await this.saveSession(sessionId, contextMessages);
      
      return {
        response: errorMessage,
        sessionId,
        messages: contextMessages
      };
    }
  }
  
  // Utility to prune messages to fit within token limits
  private static pruneMessagesToFitTokenLimit(messages: ChatCompletionRequestMessage[]): ChatCompletionRequestMessage[] {
    const MAX_TOKENS = 4000; // Lower than actual limit to leave room for response
    
    // Keep system message and most recent messages
    const systemMessages = messages.filter(m => m.role === 'system');
    const nonSystemMessages = messages.filter(m => m.role !== 'system');
    
    // Estimate token count (very rough estimate)
    const estimateTokens = (text: string) => Math.ceil(text.length / 4);
    
    let totalTokens = systemMessages.reduce(
      (sum, msg) => sum + estimateTokens(msg.content), 0
    );
    
    const prunedMessages = [...systemMessages];
    
    // Add messages from newest to oldest until we hit the limit
    for (let i = nonSystemMessages.length - 1; i >= 0; i--) {
      const msg = nonSystemMessages[i];
      const msgTokens = estimateTokens(msg.content);
      
      if (totalTokens + msgTokens < MAX_TOKENS) {
        prunedMessages.unshift(msg);
        totalTokens += msgTokens;
      } else {
        break;
      }
    }
    
    return prunedMessages;
  }
  
  // Create a new chat session
  static createSession(): string {
    return uuidv4();
  }
  
  // Clear a chat session
  static async clearSession(sessionId: string): Promise<void> {
    delete this.sessions[sessionId];
    
    try {
      await AsyncStorage.removeItem(`ai_chat_session_${sessionId}`);
    } catch (error) {
      console.error('Error clearing chat session from storage:', error);
    }
  }
}

export default AIChatProcessor; 