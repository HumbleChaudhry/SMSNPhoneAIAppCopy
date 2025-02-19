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

  async generateResponse(prompt: string, retries = 3): Promise<string> {
    console.log('🔍 Starting AI Request...');
    
    try {
      console.log('📤 Sending request to:', "https://api-inference.huggingface.co/models/HuggingFaceH4/zephyr-7b-beta");
      
      const response = await fetch(
        "https://api-inference.huggingface.co/models/HuggingFaceH4/zephyr-7b-beta",
        {
          headers: { 
            Authorization: `Bearer ${this.huggingfaceApiKey}`,
            "Content-Type": "application/json"
          },
          method: "POST",
          body: JSON.stringify({
            inputs: `<system>You are a car wash business sending SMS reminders. Your task is to create a short, friendly message that:
1. Must be under 120 characters
2. Must start with "Hi" or "Hello"
3. Must mention "10% off"
4. Must include exactly 2 emojis
5. Must be direct (no questions)
${prompt.includes('lastMessage') ? `6. Must be completely different from the last message: "${prompt.split('lastMessage: ')[1].split('\n')[0]}"` : ''}

Here is the message template to follow:
${prompt}</system>

<assistant>Hi ${prompt.includes('clientName') ? prompt.split('clientName: ')[1].split('\n')[0] : 'there'}! `,
            parameters: {
              max_new_tokens: 100,
              temperature: 0.7,
              do_sample: true,
              stop: ["\n", "</assistant>"]  // Stop at newlines or end tag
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
        .replace(/^[^a-zA-Z]*/, '')  // Remove leading non-letters
        .split(/[\n#]/)[0]           // Take first line, remove hashtags
        .replace(/\s+/g, ' ')        // Normalize spaces
        .trim();

      if (cleanText.length < 10) {
        throw new Error('Generated text too short');
      }

      console.log('🎯 Final cleaned text:', cleanText);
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