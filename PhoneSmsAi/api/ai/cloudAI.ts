import { CompanyKnowledge } from '../../src/types';
import { MessageContext } from '../../src/services/ai/messageTypes';
import { supabase } from '../../lib/supabase-api';

export class CloudAIService {
  private huggingfaceApiKey: string;
  private supabaseUrl: string;
  private supabaseKey: string;

  constructor() {
    this.huggingfaceApiKey = process.env.HUGGINGFACE_API_KEY!;
    if (!this.huggingfaceApiKey) {
      throw new Error('HUGGINGFACE_API_KEY is not set');
    }
    this.supabaseUrl = process.env.SUPABASE_URL!;
    this.supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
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

  async generateResponse(prompt: string, context: any, retries = 3): Promise<string> {
    try {
      const companyInfo = context.companyKnowledge;
      const hours = companyInfo.business_hours ? JSON.parse(companyInfo.business_hours) : null;
      
      // Format business hours nicely
      const formattedHours = hours ? `
Monday-Friday: ${hours.monday.open} - ${hours.monday.close}
Saturday: ${hours.saturday.open} - ${hours.saturday.close}
Sunday: ${hours.sunday.closed ? 'Closed' : `${hours.sunday.open} - ${hours.sunday.close}`}
` : 'Not specified';

      const systemPrompt = `<system>You are a helpful assistant for ${companyInfo.name}. 

IMPORTANT RULES:
- ONLY answer what was specifically asked
- DO NOT include address/phone unless specifically asked
- Keep responses under 160 characters
- Be direct and to the point
- NEVER make up information
- Use ONLY the information provided below
- ALWAYS rephrase answers to match the specified tone
- Make each response unique and natural sounding

TONE: ${companyInfo.tone || 'professional'}
TONE EXAMPLES:
professional: "We specialize exclusively in pre-owned vehicles."
friendly: "We're all about quality used cars - that's our specialty!"
casual: "Yep, we're strictly a used car dealership!"

CHAT HISTORY:
Previous message: ${context.lastMessage || 'None'}
Current tone: ${companyInfo.tone || 'professional'}

COMPANY INFO:
${companyInfo.about || 'Not specified'}

BUSINESS DETAILS:
Hours: ${formattedHours}
Service Areas: ${companyInfo.service_areas?.map(area => area.name).join(', ') || 'Not specified'}

FAQS:
${companyInfo.faqs?.map(faq => `Q: ${faq.question}\nA: ${faq.answer}`).join('\n\n') || ''}

RELEVANT MATCHES FROM KNOWLEDGE BASE:
${companyInfo.relevantChunks?.map(chunk => chunk.chunk_text).join('\n') || 'No relevant matches found'}

Question: ${prompt}</system>

<assistant>`;

      const response = await fetch(
        "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2",
        {
          headers: { 
            "Authorization": `Bearer ${this.huggingfaceApiKey}`,
            "Content-Type": "application/json"
          },
          method: "POST",
          body: JSON.stringify({
            inputs: systemPrompt,
            parameters: {
              max_new_tokens: 150,
              temperature: 0.7,
              do_sample: true,
              stop: ["</assistant>"]
            }
          })
        }
      );

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const responseText = await response.text();
      let result = JSON.parse(responseText);

      // Extract only the assistant's response
      const assistantResponse = result[0].generated_text.split('<assistant>')[1]?.trim();
      if (!assistantResponse) {
        throw new Error('No assistant response found');
      }

      return assistantResponse;
    } catch (error) {
      console.error('AI Service Error:', error);
      throw error;
    }
  }

  private buildSystemPrompt(knowledge?: CompanyKnowledge): string {
    if (!knowledge) {
      return 'You are a helpful car detailing assistant.';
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

  private async getCompanyContext(prompt: string): Promise<string | null> {
    // TODO: Implement company knowledge retrieval from Supabase
    return null;
  }

  private cleanResponse(text: string): string {
    return text
      .split(/[\n#]/)[0]
      .replace(/#\w+/g, '')
      .replace(/\s+/g, ' ')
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
}