import { EmbeddingService } from './embeddings';
import { supabase } from '../../lib/supabase';
import { Company } from '../stores/CompanyStore';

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

/**
 * Safely creates a company using the secure RPC function
 * This prevents the duplicate key errors that can occur when creating a company
 */
export const safeCreateCompany = async (data: Partial<Company>): Promise<Company | null> => {
  try {
    // Call the secure RPC function that handles company creation with membership
    const { data: companyId, error } = await supabase.rpc('create_company_with_membership', {
      p_name: data.name,
      p_status: data.status || 'active',
      p_metrics: data.metrics || { clientCount: 0, messageCount: 0, generatorCount: 0 },
      p_settings: data.settings || {},
      p_phone: data.phone || null,
      p_address: data.address || null,
      p_city: data.city || null,
      p_country: data.country || 'US',
      p_business_hours: data.business_hours || '9am-5pm Monday to Friday',
      p_twilio_phone_number: data.twilio_phone_number || null
    });

    if (error) throw error;

    // If successful, fetch the newly created company
    const { data: company, error: fetchError } = await supabase
      .from('companies')
      .select('*')
      .eq('id', companyId)
      .single();

    if (fetchError) throw fetchError;

    return company;
  } catch (error: any) {
    console.error('Error safely creating company:', error);
    throw error;
  }
};

/**
 * Safe function to ensure a user is a member of a company
 */
export const ensureCompanyMembership = async (
  companyId: string,
  userId?: string,
  role: 'owner' | 'admin' | 'member' = 'owner'
): Promise<boolean> => {
  try {
    // If no userId provided, use current authenticated user
    const user = userId || (await supabase.auth.getUser()).data.user?.id;
    
    if (!user) {
      throw new Error('No user ID provided and not authenticated');
    }

    // Call the RPC function that safely creates a membership without duplicate errors
    const { data, error } = await supabase.rpc('safe_create_company_membership', {
      p_company_id: companyId,
      p_user_id: user,
      p_role: role
    });

    if (error) throw error;
    
    return !!data; // Return true if successful
  } catch (error: any) {
    console.error('Error ensuring company membership:', error);
    return false;
  }
}; 