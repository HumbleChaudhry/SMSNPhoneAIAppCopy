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
    // Only allow letters, numbers, basic punctuation, and common emojis
    const validPattern = /^[a-zA-Z0-9\s!.,'"?%$@()\u{1F300}-\u{1F9FF}]+$/u;
    
    // Must contain at least one letter
    const hasLetters = /[a-zA-Z]/.test(text);
    
    // Count emojis (should be exactly 2)
    const emojiCount = (text.match(/[\u{1F300}-\u{1F9FF}]/gu) || []).length;
    
    // Must not have hashtags
    const hasHashtags = text.includes('#');
    
    return validPattern.test(text) && 
           hasLetters && 
           emojiCount === 2 && 
           !hasHashtags;
  }

  async generateResponse(prompt: string, retries = 3): Promise<string> {
    console.log('🔍 Starting AI Request...');
    
    try {
      console.log('📤 Sending request to:', "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2");
      
      const response = await fetch(
        "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2",
        {
          headers: { 
            Authorization: `Bearer ${this.huggingfaceApiKey}`,
            "Content-Type": "application/json"
          },
          method: "POST",
          body: JSON.stringify({
            inputs: `<system>Generate a short car wash SMS reminder. Requirements:
- Must be under 120 characters
- Must start with "Hi" or "Hello"
- Must include "${prompt.includes('clientName') ? prompt.split('clientName: ')[1].split('\n')[0] : 'there'}"
- Must mention "10% off"
- Must include exactly 2 emojis (🚗 💦 ✨ 💫 🌟)
- Must be direct and friendly
- Do NOT include hashtags or special formatting
- Generate a completely unique message (Seed: ${Date.now()})
${prompt.includes('lastMessage') ? `- Must be different from: "${prompt.split('lastMessage: ')[1].split('\n')[0]}"` : ''}</system>

<assistant>Hi ${prompt.includes('clientName') ? prompt.split('clientName: ')[1].split('\n')[0] : 'there'}! `,
            parameters: {
              max_new_tokens: 100,
              temperature: 0.9,
              top_p: 0.9,
              do_sample: true,
              stop: ["\n", "</assistant>", "#"]
            }
          }),
        }
      ).catch(error => {
        console.error('🚨 Fetch Error:', error);
        throw error;
      });

      console.log('📥 Got response, status:', response.status);
      
      const responseText = await response.text().catch(error => {
        console.error('🚨 Text Read Error:', error);
        throw error;
      });
      
      console.log('📄 Response text received, length:', responseText.length);

      if (response.status === 503 && retries > 0) {
        console.log('🔄 Model loading, retrying in 5 seconds...');
        await new Promise(resolve => setTimeout(resolve, 5000));
        return this.generateResponse(prompt, retries - 1);
      }

      if (!response.ok) {
        throw new Error(`Hugging Face API error: Status ${response.status} - ${responseText}`);
      }

      let result;
      try {
        result = JSON.parse(responseText);
        console.log('Raw AI response:', result);
      } catch (e) {
        console.error('🚨 JSON Parse Error:', e, 'Text:', responseText);
        throw e;
      }

      const text = result[0]?.generated_text;
      if (!text) {
        throw new Error('Empty response from AI');
      }

      // Extract only the assistant's response after <assistant>
      const assistantResponse = text.split('<assistant>')[1]?.trim();
      if (!assistantResponse) {
        throw new Error('No assistant response found');
      }

      const cleanText = assistantResponse
        .split(/[\n#]/)[0]           // Take first line, remove hashtags
        .replace(/#\w+/g, '')        // Remove any remaining hashtags
        .replace(/\s+/g, ' ')        // Normalize spaces
        .trim();

      if (!cleanText || cleanText.length < 20) {
        throw new Error('Generated text too short or empty');
      }

      return cleanText;

    } catch (error) {
      console.error('💥 Detailed Error:', {
        name: error instanceof Error ? error.name : undefined,
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        cause: error instanceof Error ? error.cause : undefined
      });
      throw error;
    }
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