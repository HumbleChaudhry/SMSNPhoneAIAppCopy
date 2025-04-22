export class CloudAIService {
  private huggingfaceApiKey: string;

  constructor() {
    this.huggingfaceApiKey = process.env.HUGGINGFACE_API_KEY!;
  }

  async generateResponse(prompt: string) {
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
      throw new Error('Failed to generate response from Hugging Face API');
    }

    const result = await response.json();
    return result[0]?.generated_text || '';
  }
} 