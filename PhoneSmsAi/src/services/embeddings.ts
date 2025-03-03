import { createClient } from '@supabase/supabase-js';
import { OpenAIEmbeddings } from 'langchain/embeddings/openai';

export class EmbeddingService {
  private embeddings: OpenAIEmbeddings;
  
  constructor() {
    this.embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: 'text-embedding-ada-002'
    });
  }

  async embedText(text: string): Promise<number[]> {
    const embedding = await this.embeddings.embedQuery(text);
    return embedding;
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