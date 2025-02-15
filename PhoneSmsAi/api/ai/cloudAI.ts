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

  async generateResponse(prompt: string, retries = 3) {
    console.log('🔍 Starting AI Request...');
    
    try {
      console.log('📤 Sending request to:', "https://api-inference.huggingface.co/models/distilgpt2");
      
      const response = await fetch(
        "https://api-inference.huggingface.co/models/distilgpt2",
        {
          headers: { 
            Authorization: `Bearer ${this.huggingfaceApiKey}`,
            "Content-Type": "application/json"
          },
          method: "POST",
          body: JSON.stringify({
            inputs: prompt,
            parameters: {
              max_length: 30,
              temperature: 0.7,
              top_p: 0.9,
              do_sample: true,
              num_return_sequences: 1,
              return_full_text: false,
              wait_for_model: true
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
        console.log('✅ Parsed JSON successfully');
      } catch (e) {
        console.error('🚨 JSON Parse Error:', e, 'Text:', responseText);
        throw e;
      }

      const text = result[0]?.generated_text || '';
      const cleanText = text
        .replace(/^[^a-zA-Z]*/, '')
        .split(/[\n#]/)[0]
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 160);

      if (!cleanText) {
        throw new Error('No valid text generated');
      }

      console.log('🎯 Final cleaned text:', cleanText);
      return cleanText;

    } catch (error) {
      console.error('💥 Detailed Error:', {
        name: error.name,
        message: error.message,
        stack: error.stack,
        cause: error.cause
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