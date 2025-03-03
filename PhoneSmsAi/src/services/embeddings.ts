import { supabase } from '../../lib/supabase';

export class EmbeddingService {
  private huggingfaceApiKey: string;

  constructor() {
    this.huggingfaceApiKey = process.env.HUGGINGFACE_API_KEY!;
    if (!this.huggingfaceApiKey) {
      throw new Error('HUGGINGFACE_API_KEY is not set');
    }
  }

  async embedText(text: string): Promise<number[]> {
    const response = await fetch(
      "https://api-inference.huggingface.co/models/sentence-transformers/all-MiniLM-L6-v2",
      {
        method: "POST",
        headers: { 
          Authorization: `Bearer ${this.huggingfaceApiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ inputs: text })
      }
    );

    if (!response.ok) {
      throw new Error(`Embedding API error: ${response.status}`);
    }

    const embeddings = await response.json();
    return embeddings[0]; // Returns the first embedding vector
  }

  async similaritySearch(text: string, companyId: string, limit = 5) {
    const embedding = await this.embedText(text);
    
    const { data } = await supabase.rpc('match_company_knowledge', {
      query_embedding: embedding,
      company_id: companyId,
      match_threshold: 0.7,
      match_count: limit
    });

    return data;
  }
} 