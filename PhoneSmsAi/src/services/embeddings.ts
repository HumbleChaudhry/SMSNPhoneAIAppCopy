import { supabase } from '../../lib/supabase';
import OpenAI from 'openai';

export class EmbeddingService {
  private openai: OpenAI;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not set');
    }
    this.openai = new OpenAI({ apiKey });
  }

  async embedText(text: string): Promise<number[]> {
    try {
      const response = await this.openai.embeddings.create({
        model: "text-embedding-3-small",
        input: text,
        encoding_format: "float"
      });

      if (!response.data?.[0]?.embedding) {
        console.log('OpenAI embedding failed, using fallback');
        return new Array(384).fill(0);
      }

      return response.data[0].embedding;
    } catch (error) {
      console.error('OpenAI embedding error:', error);
      return new Array(384).fill(0);
    }
  }

  async similaritySearch(query: string, companyId: string): Promise<any[]> {
    try {
      const queryEmbedding = await this.embedText(query);
      
      const { data: matches } = await supabase.rpc('match_company_knowledge', {
        query_embedding: queryEmbedding,
        company_id: companyId,
        match_threshold: 0.5, // Lower threshold for better matches
        match_count: 5
      });

      if (matches) {
        console.log('Found relevant matches:', matches.length);
      }

      return matches || [];
    } catch (error) {
      console.error('Similarity search error:', error);
      return [];
    }
  }
} 