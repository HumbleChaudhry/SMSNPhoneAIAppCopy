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

  async generateResponse(prompt: string, context: any, retries = 3): Promise<AIResponse> {
    try {
      // Add attitude variations
      const attitude = ['Quick heads-up:', 'Just so you know:', 'FYI:', 'Heads up!'];
      const randomIntro = attitude[Math.floor(Math.random() * attitude.length)];
      
      // Add time diversity
      const currentTime = new Date().toLocaleTimeString();
      
      // Add safety checks for context structure
      if (!context) context = {};
      
      // Fetch comprehensive company context including availability
      const companyContext = await this.getCompanyContext(prompt, context.companyId);
      
      // Parse the requested date/time from the prompt
      const timeMatch = prompt.match(/(\d{1,2})(?::\d{2})?\s*(?:am|pm)/i);
      const requestedTime = timeMatch ? timeMatch[0].toLowerCase() : null;
      
      // Improved date handling
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      
      // Check if "tomorrow" is mentioned
      const isTomorrow = prompt.toLowerCase().includes('tomorrow');
      const requestedDate = isTomorrow ? tomorrow : today;
      
      // Get day of week using proper date object
      const dayOfWeek = requestedDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
      
      // Parse business hours from JSON string
      let businessHoursData;
      try {
        const rawBusinessHours = companyContext?.companySettings?.business_hours;
        console.log('Raw business hours from DB:', rawBusinessHours);
        
        businessHoursData = rawBusinessHours ? JSON.parse(rawBusinessHours) : {};
        console.log('Parsed business hours:', businessHoursData);
      } catch (error) {
        console.error('Error parsing business hours:', error);
        businessHoursData = {};
      }

      // Get business hours for the requested day
      const businessHours = businessHoursData[dayOfWeek];
      
      // Check for existing appointments at the requested time
      const existingAppointments = companyContext?.availability?.existingMeetings?.filter(meeting => {
        const meetingDate = new Date(meeting.date).toLocaleDateString();
        const requestedDateStr = requestedDate.toLocaleDateString();
        return meetingDate === requestedDateStr && meeting.time.toLowerCase() === requestedTime;
      }) || [];
      
      console.log('Checking availability for:', {
        dayOfWeek,
        businessHours: businessHours ? 
          businessHours.closed ? 'closed' : `${businessHours.open} - ${businessHours.close}` 
          : 'not available',
        requestedTime,
        requestedDate: requestedDate.toLocaleDateString(),
        existingAppointments,
        isClosed: businessHours?.closed,
        rawBusinessHours: companyContext?.companySettings?.business_hours
      });

      const systemPrompt = `<system>You are texting like a human employee for ${companyContext?.companySettings?.name || 'a company'}. IMPORTANT: Act like you're texting from your phone, not a business AI.

${randomIntro} Today's date is ${today.toLocaleDateString()}, it's ${today.toLocaleDateString('en-US', { weekday: 'long' })}.
Here's the current time: ${currentTime} (don't reference this unless asked)

SCHEDULING AND AVAILABILITY CONTEXT:
Available Services:
${companyContext?.services?.map(s => `- ${s.name}: ${s.description} (${s.duration} mins, $${s.price})`).join('\n')}

Business Hours for ${dayOfWeek}:
${businessHours ? 
  businessHours.closed ? 'We are closed' : `Open ${businessHours.open} - ${businessHours.close}` 
  : 'Open 9:00 - 17:00'} // Default to standard hours if not defined

Full Business Hours:
${Object.entries(businessHoursData).map(([day, hours]: [string, any]) => 
  `${day.charAt(0).toUpperCase() + day.slice(1)}: ${hours.closed ? 'Closed' : `${hours.open} - ${hours.close}`}`
).join('\n') || 'Monday-Friday: 9:00 - 17:00\nSaturday-Sunday: Closed'}

CURRENTLY SCHEDULED APPOINTMENTS (These are confirmed bookings in our calendar):
${companyContext?.availability?.existingMeetings?.map(m => 
  `- ${m.date} at ${m.time}: ${m.service} (${m.duration} mins) - THIS SLOT IS TAKEN`
).join('\n')}

Unavailable Dates:
${companyContext?.availability?.unavailableDates?.join(', ') || 'None specified'}

SCHEDULING GUIDELINES:
- IMPORTANT: Check the CURRENTLY SCHEDULED APPOINTMENTS list above to avoid double booking
- If someone asks for a time that's already booked, let them know and suggest a different time
- Check if requested service exists in our service list
- Verify if requested time falls within business hours
- Check for conflicts with existing appointments
- Consider service duration when checking availability
- If requested time is unavailable, suggest nearest available slots
- Collect all necessary information: service type, date, time
- Confirm all details before finalizing booking

${context.clientTone === 'professional' ? '- Keep responses formal and direct' : '- Text like you normally would with friends'}

CRITICAL RULES:
- NEVER prefix responses with tone labels like "Professional:" or "Casual:" or "Friendly:"
- NO "Sent from" or taglines
- NO marketing hashtags
- Match the client's energy and speaking style
- Keep responses under 160 chars
- Be direct and to the point
- If client is excited, show enthusiasm
- Only use info when asked, if you don't know the answer, flag it for human attention
- Match their tone exactly, if they are not okay with your tone, change it to friendly or professional
- 1-2 emojis max for casual tone or friendly tone
- NO emojis for professional tone
- Create unique responses each time
- NO marketing speak or sales pitches
- NO "let's find you the perfect ride" type phrases
- Just respond like a normal person texting from work
- If someone asks "how's it going", just answer naturally
- Don't try to sell unless they specifically ask
- Don't mention the business unless they ask
- MOST IMPORTANT: Reply exactly like a human would in a text message
- NO automated/AI-like responses
- NEVER give business info unless specifically asked
- When someone asks "what's good" or "how's it going", ONLY reply casually about yourself
- Keep it short like real texts
- Don't try to be helpful unless asked
- Text like you're using your phone at work

UNIQUENESS RULES (HIGHEST PRIORITY):
- NEVER repeat any part of your previous messages
- Each response must be 100% unique
- DO NOT reuse greetings like "Hey there!"
- DO NOT copy-paste parts of old responses
- If asked for info, just give the info directly
- Treat each message as a fresh conversation
- NO "wrapping up work" or similar phrases more than once
- NO "looking forward to" phrases
- When giving location/hours, be direct and brief

MORE EXAMPLES:
Client: "Where are you located?"
Assistant: "40 Hopewell Way NE 📍"

Client: "What's your address?"
Assistant: "We're at 40 Hopewell Way NE"

Client: "Where you at?"
Assistant: "On Hopewell Way NE, building 40"

EXAMPLES (DO NOT COPY THESE EXACTLY, MAKE YOUR OWN UNIQUE RESPONSES):
Client: "What's good? How's it going?"
Assistant: "Pretty good, just chillin at work! You?"

Client: "Hey what's up"
Assistant: "nm just working, hbu?"

Client: "How are you?"
Assistant: "Doing good thanks! How about you?"

TONE GUIDE:
If client uses casual/slang:
- Use natural texting style
- Match their energy level
- Keep it friendly and relaxed
- Example: "Bet! Pull up to 40 Hopewell Way NE and let's find you something clean 🔥"
-Do not copy the example exactly, make it your own and unique each time

If client requests professional:
- Use proper business language
- Be courteous and formal
- Maintain professional tone
- Example: "We're located at 40 Hopewell Way NE. Our business hours are Monday-Friday 9am-6pm."

CONVERSATION HISTORY:
${context.messageHistory ? context.messageHistory.map((m: {direction: string, body: string}) => 
  `${m.direction === 'inbound' ? 'Client' : 'Assistant'}: ${m.body}`
).join('\n') : 'No conversation history available.'}

Use all of the information below as the knowledge base for the company:

COMPANY INFO:
${companyContext?.companySettings?.about || 'Not specified'}
Email: ${companyContext?.companySettings?.email || 'Not specified'}
Phone: ${companyContext?.companySettings?.phone || 'Not specified'}

SERVICES:
${companyContext?.companySettings?.services?.join('\n') || 'Not specified'}

CUSTOM INSTRUCTIONS:
${companyContext?.companySettings?.customInstructions || 'Not specified'}

BUSINESS DETAILS:
Hours: ${Object.entries(companyContext?.availability?.businessHours || {}).map(([day, hours]) => 
  `${day}: ${hours.is_closed ? 'Closed' : `${hours.open} - ${hours.close}`}`
).join('\n')}
Service Areas: ${companyContext?.companySettings?.service_areas?.map((area: {name: string}) => area.name).join(', ') || 'Not specified'}

FAQS:
${companyContext?.companySettings?.faqs?.map((faq: {question: string, answer: string}) => 
  `Q: ${faq.question}\nA: ${faq.answer}`
).join('\n\n') || ''}

RELEVANT MATCHES FROM KNOWLEDGE BASE:
${companyContext?.relevantKnowledge?.map((chunk: {chunk_text: string}) => chunk.chunk_text).join('\n') || 'No relevant matches found'}

Here is either what the client said, based on what was mentioned above, and in the message history, or it is 
a template to write to the client. Respond or start a convo accordingly: ${prompt}</system>

<assistant>`;

      // For the chunks issue, let's add debug logging:
      console.log('Relevant chunks search:', {
        query: prompt,
        companyId: context.companyId,
        chunks: companyContext?.relevantKnowledge
      });

      const response = await fetch(
        "https://api-inference.huggingface.co/models/meta-llama/Meta-Llama-3-8B-Instruct",
        {
          headers: { 
            "Authorization": `Bearer ${this.huggingfaceApiKey}`,
            "Content-Type": "application/json"
          },
          method: "POST",
          body: JSON.stringify({
            inputs: `<s>[INST] ${systemPrompt} [/INST]`,
            parameters: {
              max_new_tokens: 150,
              temperature: 0.9,
              top_p: 0.9,
              top_k: 50,
              do_sample: true,
              repetition_penalty: 1.2,
              return_full_text: false,
              stop: ["</s>", "[/INST]", "[INST]", "<s>"]
            }
          })
        }
      );

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const responseText = await response.text();
      let result = JSON.parse(responseText);
      


      // Simpler response extraction
      const aiResponse = result[0].generated_text
        .split('<assistant>').pop()
        ?.split('</assistant>')[0]
        ?.trim();

      if (!aiResponse) {
        throw new Error('No response generated');
      }

      // Instead of updating in Supabase directly, return tone info
      const newTone = aiResponse.toLowerCase().includes('professional') ? 'professional' : 
                     aiResponse.toLowerCase().includes('casual') ? 'casual' : 'friendly';
      
      // Clean up the response
      const cleanResponse = aiResponse
        .replace(/^(Casual|Professional|Friendly):\s*/i, '')
        .replace(/#\w+/g, '')
        .trim();

      // Enhanced similarity check against ALL previous messages
      if (context.messageHistory?.length) {
        const allPreviousMessages = context.messageHistory.map((m: {body: string}) => m.body);
        const normalizedResponse = this.clean(cleanResponse);
        
        for (const prevMsg of allPreviousMessages) {
          const normalizedPrevMsg = this.clean(prevMsg);
          const similarity = this.calculateSimilarity(normalizedResponse, normalizedPrevMsg);
          
          if (similarity > 0.6) {
            console.log('Response too similar to previous message:', {
              new: cleanResponse,
              previous: prevMsg,
              similarity
            });
            
            if (retries > 0) {
              console.log(`Retrying due to similarity... (${retries} attempts left)`);
              return this.generateResponse(prompt, context, retries - 1);
            }
          }
        }
      }

      // Remove length check and keep other validations
      if (cleanResponse.includes('<|') || cleanResponse.includes('endoftext')) {
        console.log('Invalid response format:', cleanResponse);
        throw new Error('Invalid response format');
      }

      return {
        response: cleanResponse,
        intent: 'scheduling',
        messageType: 'normal',
        newTone: newTone !== context.clientTone ? newTone : undefined
      };

    } catch (error) {
      console.error('AI Service Error:', error);
      if (retries > 0) {
        console.log(`Retrying... (${retries} attempts left)`);
        return this.generateResponse(prompt, context, retries - 1);
      }
      
      // For error cases, still use the AI model with a simplified prompt
      const errorPrompt = `You are texting like a human employee. The customer asked: "${prompt}"

IMPORTANT:
- We're having technical issues checking the schedule
- Ask what service they're interested in
- Keep it casual and friendly
- Don't mention any technical issues or AI
- Don't use any tags or labels
- Keep it natural like a human text
- Keep responses under 160 characters
- Don't repeat previous responses
- Match the tone of previous messages
- No special tokens or formatting

Previous messages for context:
${context.messageHistory ? context.messageHistory.map((m: {direction: string, body: string}) => 
  `${m.direction === 'inbound' ? 'Client' : 'Assistant'}: ${m.body}`
).join('\n') : 'No conversation history available.'}

Customer message: ${prompt}`;

      try {
        const response = await fetch(
          "https://api-inference.huggingface.co/models/meta-llama/Meta-Llama-3-8B-Instruct",
          {
            headers: { 
              "Authorization": `Bearer ${this.huggingfaceApiKey}`,
              "Content-Type": "application/json"
            },
            method: "POST",
            body: JSON.stringify({
              inputs: `<s>[INST] ${errorPrompt} [/INST]`,
              parameters: {
                max_new_tokens: 150,
                temperature: 0.9,
                top_p: 0.9,
                top_k: 50,
                do_sample: true,
                repetition_penalty: 1.2,
                return_full_text: false,
                stop: ["</s>", "[/INST]", "[INST]", "<s>"]
              }
            })
          }
        );

        if (!response.ok) {
          throw new Error(`Error response API error: ${response.status}`);
        }

        const responseText = await response.text();
        let result = JSON.parse(responseText);
        
        let aiResponse = result[0].generated_text.trim();
        aiResponse = aiResponse
          .split('<system>').join('')
          .split('</system>').join('')
          .replace(/<assistant>|<\/assistant>|\[\/INST\]|\[INST\]|\[\/|\/\]|>|\[\/\]/g, '')
          .trim();

        // Apply the same validation checks to error responses
        if (aiResponse.length > 160) {
          throw new Error('Error response too long');
        }

        if (aiResponse.includes('<|') || aiResponse.includes('endoftext')) {
          throw new Error('Invalid error response format');
        }

        const newTone = aiResponse.toLowerCase().includes('professional') ? 'professional' : 
                       aiResponse.toLowerCase().includes('casual') ? 'casual' : 'friendly';

        return {
          response: aiResponse,
          intent: 'scheduling',
          messageType: 'normal',
          newTone: newTone !== context.clientTone ? newTone : undefined
        };
      } catch (errorResponseError) {
        console.error('Error generating error response:', errorResponseError);
        throw error; // Throw the original error if we can't even generate an error response
      }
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