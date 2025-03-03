import { EmbeddingService } from './embeddings';
import { supabase } from '../../lib/supabase';
export class CompanyService {
  private embeddingService: EmbeddingService;

  constructor() {
    this.embeddingService = new EmbeddingService();
  }

  async updateCompanyKnowledge(companyId: string, knowledge: any) {
    // First delete old embeddings
    await supabase
      .from('company_knowledge_embeddings')
      .delete()
      .eq('company_id', companyId);

    // Split knowledge into chunks and embed
    const chunks = this.chunkKnowledge(knowledge);
    
    for (const chunk of chunks) {
      const embedding = await this.embeddingService.embedText(chunk.text);
      
      await supabase
        .from('company_knowledge_embeddings')
        .insert({
          company_id: companyId,
          chunk_text: chunk.text,
          embedding,
          metadata: chunk.metadata
        });
    }
  }

  private chunkKnowledge(knowledge: any): Array<{ text: string; metadata: any }> {
    const chunks = [];
    
    if (knowledge.about) {
      chunks.push({ text: knowledge.about, metadata: { type: 'about' } });
    }
    
    if (knowledge.services?.length) {
      knowledge.services.forEach((service: string) => {
        chunks.push({ text: service, metadata: { type: 'service' } });
      });
    }
    
    return chunks;
  }
} 