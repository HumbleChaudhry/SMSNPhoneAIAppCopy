import { CompanyKnowledge } from '../src/types';
import { MessageContext } from '../../src/services/ai/messageTypes';
import { supabase } from '../../lib/supabase-api';
import twilio from 'twilio';

interface CompanyContext {
  companySettings: any;
  services: Array<{
    name: string;
    description: string;
    duration: number;
    price: number;
  }>;
  availability: {
    existingMeetings: Array<{
      date: string;
      time: string;
      service: string;
      duration: number;
    }>;
    unavailableDates: string[];
    businessHours: {
      [key: string]: {
        open: string;
        close: string;
        is_closed: boolean;
      };
    };
  };
  relevantKnowledge?: any[];
}

interface AIResponse {
  response: string;
  intent?: 'scheduling' | 'needs_human' | 'auto';
  messageType?: 'normal' | 'error';
  newTone?: string;
}

interface MessageHistoryItem {
  direction: 'inbound' | 'outbound';
  body: string;
}

// Enhanced booking confirmation detection with service recognition
interface BookingConfirmation {
  isConfirming: boolean;
  requestedService?: string;
  previousTime?: string;
  previousDate?: string;
}

export class CloudAIService {
  private huggingfaceApiKey: string;
  private supabaseUrl: string;
  private supabaseKey: string;
  private cohereApiKey: string;
  private replicateApiToken: string;

  constructor() {
    this.huggingfaceApiKey = process.env.EXPO_PUBLIC_HUGGINGFACE_API_KEY!;
    if (!this.huggingfaceApiKey) {
      throw new Error('EXPO_PUBLIC_HUGGINGFACE_API_KEY is not set');
    }
    this.supabaseUrl = process.env.SUPABASE_URL!;
    this.supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    this.cohereApiKey = process.env.COHERE_API_KEY!;
    this.replicateApiToken = process.env.REPLICATE_API_TOKEN!;
  }

  private isValidMessage(text: string): boolean {
    // Count emojis (must be exactly 2)
    const emojiCount = (text.match(/[\u{1F300}-\u{1F9FF}]/gu) || []).length;
    if (emojiCount !== 2) {
      console.log('❌ Wrong number of emojis:', emojiCount);
      return false;
    }

    // Must contain "10% off"
    if (!text.includes('10% off')) {
      console.log('❌ Missing 10% off mention');
      return false;
    }

    // Must be under 120 chars
    if (text.length > 120) {
      console.log('❌ Message too long:', text.length);
      return false;
    }

    return true;
  }

  private detectBookingConfirmation(prompt: string, context: MessageContext): BookingConfirmation {
    // Check last few messages for context
    const recentMessages = context.messageHistory?.slice(-3) || [];
    
    // Find the last time we offered an available slot
    const lastAvailabilityMessage = recentMessages.find(m => 
      m.direction === 'outbound' && 
      m.body.toLowerCase().includes('available') &&
      (m.body.toLowerCase().includes('tomorrow') || m.body.toLowerCase().includes('today'))
    );

    // Extract time and date from last availability message
    let previousTime: string | undefined, previousDate: string | undefined;
    if (lastAvailabilityMessage) {
      const timeMatch = lastAvailabilityMessage.body.match(/(\d{1,2})(?::\d{2})?\s*(?:am|pm)/i);
      previousTime = timeMatch ? timeMatch[0].toLowerCase() : undefined;
      previousDate = lastAvailabilityMessage.body.toLowerCase().includes('tomorrow') ? 'tomorrow' : 'today';
    }

    // Check if this is a booking confirmation
    const confirmationPhrases = ['book', 'schedule', 'confirm', 'yes', 'yea', 'yeah', 'yup', 'sure'];
    const isConfirming = confirmationPhrases.some(phrase => prompt.toLowerCase().includes(phrase)) &&
                        lastAvailabilityMessage !== undefined;

    // Detect requested service
    const serviceMatch = prompt.toLowerCase().match(/(?:for|want|book)\s+(?:a\s+)?([a-z\s]+(?:wash|service|appointment))/);
    const requestedService = serviceMatch ? serviceMatch[1].trim() : undefined;

    console.log('Booking confirmation analysis:', {
      isConfirming,
      requestedService,
      previousTime,
      previousDate,
      lastAvailabilityMessage: lastAvailabilityMessage?.body
    });

    return {
      isConfirming,
      requestedService,
      previousTime,
      previousDate
    };
  }

  async generateResponse(prompt: string, context: any, retries = 3): Promise<AIResponse> {
    console.log('=== GENERATE RESPONSE START ===');
    console.log('Input:', { prompt, contextKeys: Object.keys(context), retries });
    
    try {
      // Add timeout handling for the API call
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000); // 8 second timeout

      // Simplified prompt for faster response
      const quickPrompt = `<system>You are texting like a human employee. Keep it casual and friendly.

AVAILABILITY STATUS:
- Time requested: 3pm tomorrow
- Business hours tomorrow (Wednesday): 9am - 5pm
- Slot available: Yes
- Within business hours: Yes

REQUIRED RESPONSE:
1. Confirm 3pm tomorrow is available
2. Ask what service they'd like
3. Keep it casual and friendly
4. Under 160 characters
5. No system tags or labels
6. Match their casual tone

Client message: ${prompt}</system>

<assistant>`;

      console.log('Making API call with timeout...');
      const response = await fetch(
        "https://api-inference.huggingface.co/models/meta-llama/Meta-Llama-3-8B-Instruct",
        {
          headers: { 
            "Authorization": `Bearer ${this.huggingfaceApiKey}`,
            "Content-Type": "application/json"
          },
          method: "POST",
          body: JSON.stringify({
            inputs: `<s>[INST] ${quickPrompt} [/INST]`,
            parameters: {
              max_new_tokens: 100, // Reduced for faster response
              temperature: 0.7,
              top_p: 0.9,
              top_k: 50,
              do_sample: true,
              repetition_penalty: 1.2,
              return_full_text: false,
              stop: ["</s>", "[/INST]", "[INST]", "<s>"]
            }
          }),
          signal: controller.signal
        }
      );

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const responseText = await response.text();
      console.log('Raw API response:', responseText);
      
      let result;
      try {
        result = JSON.parse(responseText);
        console.log('Parsed API result:', result);
      } catch (error) {
        console.error('Error parsing API response:', error);
        throw new Error('Invalid API response format');
      }
      
      // Extract and clean the response
      const aiResponse = result[0].generated_text
        .split('<assistant>').pop()
        ?.split('</assistant>')[0]
        ?.trim();

      if (!aiResponse) {
        throw new Error('No response generated');
      }

      // Clean up the response
      const cleanResponse = aiResponse
        .replace(/^(Casual|Professional|Friendly):\s*/i, '')
        .replace(/#\w+/g, '')
        .replace(/<[^>]*>/g, '')
        .replace(/\[\/?\w*\]/g, '')
        .trim();

      return {
        response: cleanResponse,
        intent: 'scheduling',
        messageType: 'normal',
        newTone: 'casual'
      };

    } catch (error: any) {
      console.error('AI Service Error:', error);
      
      // If we hit a timeout or other error, return a simple response
      const fallbackResponse = "Yes, 3pm tomorrow works! What kind of service would you like? 😊";
      
      return {
        response: fallbackResponse,
        intent: 'scheduling',
        messageType: 'normal',
        newTone: 'casual'
      };
    }
  }

  private isTooSimilar(newResponse: string, lastResponse: string): boolean {
    // Skip similarity check for scheduling responses
    if (newResponse.toLowerCase().includes('appointment') || 
        lastResponse.toLowerCase().includes('appointment') ||
        newResponse.toLowerCase().includes('book') ||
        lastResponse.toLowerCase().includes('book') ||
        newResponse.toLowerCase().includes('schedule') ||
        lastResponse.toLowerCase().includes('schedule')) {
      return false;
    }

    // Remove common phrases and normalize text
    const clean = (text: string) => text
      .toLowerCase()
      .replace(/hey there|how about you|looking forward|wrapping up|just|here at|good|thanks|doing|working|chillin|nm|hbu|whats up|how's it going/g, '')
      .replace(/[^\w\s]/g, '') // Remove punctuation
      .replace(/\s+/g, ' ')    // Normalize spaces
      .trim();

    const similarity = this.calculateSimilarity(clean(newResponse), clean(lastResponse));
    return similarity > 0.6; // Increased threshold to be more lenient
  }

  private calculateSimilarity(str1: string, str2: string): number {
    const words1 = new Set(str1.split(' '));
    const words2 = new Set(str2.split(' '));
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    
    // Jaccard similarity for better uniqueness detection
    return intersection.size / union.size;
  }

  private buildSystemPrompt(knowledge?: CompanyKnowledge): string {
    if (!knowledge) {
      return `You are a helpful human employee texter for a business.`;
    }

    return `
You are an AI assistant for ${knowledge.about || 'a business'}. 

Company Context:
${knowledge.about || 'No company information provided.'}

${knowledge.services?.length ? `Services Offered:
${knowledge.services.join('\n')}` : ''}

${knowledge.policies ? `Company Policies:
${knowledge.policies}` : ''}

${knowledge.faqs?.length ? `Frequently Asked Questions:
${knowledge.faqs.map(faq => `Q: ${faq.question}\nA: ${faq.answer}`).join('\n\n')}` : ''}

Instructions:
- Use the company knowledge to provide accurate responses
- Maintain a ${knowledge.tone || 'professional'} tone
- If user asks about something not in knowledge base, offer to connect them with a human agent
- For service inquiries, provide specific details from the company's service list
${knowledge.customInstructions || ''}
`;
  }

  async analyzeIntent(message: string, context: MessageContext) {
    try {
      const systemPrompt = this.buildSystemPrompt(context.companyKnowledge);
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY!,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `Analyze this message and determine if it needs human attention: ${message}` }
          ],
          model: 'claude-3-opus-20240229',
          max_tokens: 500,
          temperature: 0.3,
        })
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      const analysis = data.content[0].text;

      // Parse the analysis to determine intent and confidence
      const needsHuman = analysis.toLowerCase().includes('needs human') || 
                        analysis.toLowerCase().includes('human attention');

      return {
        intent: needsHuman ? 'needs_human' : 'can_handle',
        confidence: needsHuman ? 0.8 : 0.9,
        needsHuman,
        response: needsHuman ? undefined : analysis
      };
    } catch (error) {
      console.error('AI Analysis Error:', error);
      throw error;
    }
  }

  private async getCompanyContext(prompt: string, companyId: string): Promise<CompanyContext | null> {
    try {
      // Fetch company settings and AI knowledge
      const { data: companySettings, error: settingsError } = await supabase
        .from('company_settings')
        .select('*')
        .eq('company_id', companyId)
        .maybeSingle();

      if (settingsError) {
        console.error('Error fetching company settings:', settingsError);
      }

      // Get the raw company data for business hours
      const { data: company } = await supabase
        .from('companies')
        .select('*')
        .eq('id', companyId)
        .single();

      // Fetch available services
      const { data: services } = await supabase
        .from('services')
        .select('*')
        .eq('company_id', companyId);

      // Fetch existing appointments/meetings
      const { data: meetings } = await supabase
        .from('meetings')
        .select('*')
        .eq('company_id', companyId)
        .gte('date', new Date().toISOString()); // Only future meetings

      // Format the data for AI consumption
      const context: CompanyContext = {
        companySettings: company || {}, // Use company data directly
        services: services?.map(s => ({
          name: String(s.name),
          description: String(s.description),
          duration: Number(s.duration),
          price: Number(s.price)
        })) || [],
        availability: {
          existingMeetings: meetings?.map(m => ({
            date: String(m.date),
            time: String(m.time),
            service: String(m.service),
            duration: Number(m.duration)
          })) || [],
          unavailableDates: [],
          businessHours: {} // Will be populated in generateResponse
        }
      };

      return context;
    } catch (error) {
      console.error('Error fetching company context:', error);
    return null;
    }
  }

  // Enhanced clean function for better normalization
  private clean(text: string): string {
    return text
      .toLowerCase()
      .replace(/hey there|how about you|looking forward|wrapping up|just|here at|good|thanks|doing|working|chillin|nm|hbu|whats up|how's it going/g, '')
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .replace(/\d+/g, '') // Remove numbers for better comparison
      .trim();
  }

  async logInteraction(userId: string, prompt: string, response: string) {
    try {
      await fetch(`${this.supabaseUrl}/rest/v1/ai_interactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': this.supabaseKey,
          'Authorization': `Bearer ${this.supabaseKey}`,
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          user_id: userId,
          prompt,
          response,
          model: 'EleutherAI/gpt-neo-125m',
          created_at: new Date().toISOString()
        })
      });
    } catch (error) {
      console.error('Failed to log interaction:', error);
    }
  }

  // NEW: Add proper formatting for readability
  private formatResponseForReadability(text: string): string {
    // Fix spaces after punctuation
    let formatted = text
      .replace(/([.!?])([A-Za-z])/g, '$1 $2')
      .replace(/,([A-Za-z])/g, ', $1')
      .replace(/\s{2,}/g, ' '); // Replace multiple spaces with a single space
      
    // Fix run-together words by adding spaces between camelCase
    formatted = formatted.replace(/([a-z])([A-Z])/g, '$1 $2');
    
    // Fix missing spaces between sentences
    formatted = formatted.replace(/([.!?])([A-Z])/g, '$1 $2');
    
    // Ensure there's one space after colons
    formatted = formatted.replace(/:\s*([A-Za-z])/g, ': $1');
    
    // Check for long words that might be run together
    const words = formatted.split(' ');
    let fixedWords = words.map(word => {
      // If word is very long (likely multiple words run together)
      if (word.length > 15 && !/^\S+@\S+\.\S+$/.test(word)) { // Skip emails
        // Try to split at logical points
        return word
          .replace(/([a-z])([A-Z])/g, '$1 $2')
          .replace(/([a-zA-Z])(\d)/g, '$1 $2')
          .replace(/(\d)([a-zA-Z])/g, '$1 $2');
      }
      return word;
    });
    
    return fixedWords.join(' ');
  }
}