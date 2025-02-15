export class CloudAIService {
  private huggingfaceApiKey: string;
  private supabaseUrl: string;
  private supabaseKey: string;

  constructor() {
    this.huggingfaceApiKey = process.env.HUGGINGFACE_API_KEY!;
    this.supabaseUrl = process.env.SUPABASE_URL!;
    this.supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  }

  async generateResponse(prompt: string) {
    console.log('📤 Sending to Hugging Face:', { prompt: prompt.substring(0, 100) + '...' });
    
    const response = await fetch(
      "https://api-inference.huggingface.co/models/gpt2",
      {
        headers: { 
          Authorization: `Bearer ${this.huggingfaceApiKey}`,
          "Content-Type": "application/json"
        },
        method: "POST",
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_length: 100,
            temperature: 0.7,
            top_p: 0.9,
          }
        }),
      }
    );

    if (!response.ok) {
      console.error('❌ Hugging Face Error:', await response.text());
      throw new Error('Failed to generate response from Hugging Face API');
    }

    const result = await response.json();
    console.log('📥 Received from Hugging Face:', {
      response: result[0]?.generated_text.substring(0, 100) + '...',
      status: response.status,
    });

    return result[0]?.generated_text || '';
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
          model: 'huggingface-gpt2',
          created_at: new Date().toISOString()
        })
      });
    } catch (error) {
      console.error('Failed to log interaction:', error);
    }
  }
} 