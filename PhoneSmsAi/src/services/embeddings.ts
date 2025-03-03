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
    try {
      const response = await fetch(
        "https://api-inference.huggingface.co/models/sentence-transformers/all-MiniLM-L6-v2",
        {
          method: "POST",
          headers: { 
            "Authorization": `Bearer ${this.huggingfaceApiKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            inputs: [text], // Send as array
            options: { 
              wait_for_model: true,
              use_cache: true
            }
          })
        }
      );

      if (!response.ok) {
        if (response.status === 503) {
          // Model is loading, wait and retry
          await new Promise(resolve => setTimeout(resolve, 5000));
          return this.embedText(text);
        }
        throw new Error(`Embedding API error: ${response.status}`);
      }

      const embeddings = await response.json();
      if (!Array.isArray(embeddings) || !embeddings[0]) {
        throw new Error('Invalid embedding response format');
      }

      return embeddings[0];
    } catch (error) {
      console.error('Embedding error:', error);
      // Return null vector if embedding fails - allows conversation to continue
      return new Array(384).fill(0); // MiniLM produces 384-dim vectors
    }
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