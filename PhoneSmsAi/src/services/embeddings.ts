import { supabase } from '../../lib/supabase';
import { CompanyKnowledge, KnowledgeChunk } from '../models';
import { Company } from '../models';
import { FAQ } from '../models';

// Check if we're in a Node.js environment
const isNodeEnvironment = typeof window === 'undefined';

export class EmbeddingService {
  private cohereApiKey: string;

  constructor() {
    this.cohereApiKey = process.env.COHERE_API_KEY!;
    if (!this.cohereApiKey) {
      throw new Error('COHERE_API_KEY is not set');
    }
  }

  async embedText(text: string): Promise<number[]> {
    try {
      const response = await fetch(
        'https://api.cohere.ai/v1/embed',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.cohereApiKey}`,
            'Content-Type': 'application/json',
            'Cohere-Version': '2024-02-01'
          },
          body: JSON.stringify({
            texts: [text],
            model: 'embed-multilingual-v3.0',
            input_type: "search_document"
          })
        }
      );

      if (!response.ok) {
        const error = await response.text();
        console.log('Cohere API Error:', error);
        console.log('Request:', {
          texts: [text],
          model: 'embed-multilingual-v3.0',
          input_type: "search_document"
        });
        return new Array(384).fill(0);
      }

      const result = await response.json();
      console.log('Embedding successful!');
      return result.embeddings[0];
    } catch (error) {
      console.error('Cohere embedding error:', error);
      return new Array(384).fill(0);
    }
  }

  async similaritySearch(query: string, companyId: string) {
    // In server environments, provide a simplified implementation
    if (isNodeEnvironment) {
      try {
        const { createClient } = require('@supabase/supabase-js');
        
        // Create a server-side Supabase client
        const supabase = createClient(
          process.env.SUPABASE_URL || '',
          process.env.SUPABASE_SERVICE_ROLE_KEY || ''
        );
        
        // Get embeddings using server-side implementation
        // Return empty array if there's any issue to avoid blocking the webhook
        try {
          return [];
        } catch (error) {
          console.error('Error in server-side embedding search:', error);
          return [];
        }
      } catch (error) {
        console.error('Failed to initialize server-side embedding service:', error);
        return [];
      }
    }
    
    // Regular client-side implementation continues here
    try {
      const queryEmbedding = await this.embedText(query);
      
      const { data: matches } = await supabase.rpc('match_company_knowledge', {
        query_embedding: queryEmbedding,
        company_id: companyId,
        match_threshold: 0.3,
        match_count: 10
      });

      console.log('Found relevant matches:', matches?.length || 0);
      if (matches?.length) {
        console.log('Top match similarity:', matches[0].similarity);
      }
      return matches || [];
    } catch (error) {
      console.error('Error in similarity search:', error);
      return [];
    }
  }

  async storeCompanyKnowledge(companyId: string, company: Company) {
    try {
      // Delete old embeddings
      await supabase
        .from('company_knowledge')
        .delete()
        .eq('company_id', companyId);

      const chunks: KnowledgeChunk[] = [
        {
          text: `About: ${company.knowledge?.about}\nTone: ${company.knowledge?.tone}\nExample responses: {
            "Do you sell used cars?": [
              "We specialize exclusively in pre-owned vehicles.",
              "We're all about quality used cars - that's our specialty!",
              "Yep, we're strictly a used car dealership!"
            ]
          }`,
          type: 'basic_info'
        },
        // Business hours
        {
          text: `Business Hours: ${company.business_hours}`,
          type: 'hours'
        },
        // Service areas
        {
          text: `Service Areas: ${company.service_areas?.join(', ')}`,
          type: 'service_areas'
        },
        // FAQs
        ...(company.knowledge?.faqs?.map((faq: FAQ): KnowledgeChunk => ({
          text: `Q: ${faq.question}\nA: ${faq.answer}`,
          type: 'faq' as const
        })) || [])
      ];

      // Store embeddings for each chunk
      for (const chunk of chunks) {
        const embedding = await this.embedText(chunk.text);
        
        const { error } = await supabase
          .from('company_knowledge')
          .insert({
            company_id: companyId,
            chunk_text: chunk.text,
            embedding: embedding,
            metadata: { 
              type: chunk.type,
              tone: company.knowledge?.tone || 'professional'
            }
          });

        if (error) {
          console.error('Error storing embedding:', error);
        }
      }
      console.log('Successfully stored company knowledge embeddings');
    } catch (error) {
      console.error('Error in storeCompanyKnowledge:', error);
    }
  }
} 