// Add proper error handling for embedding storage
async storeCompanyKnowledge(companyId: string, company: Company) {
  try {
    const chunks = this.prepareKnowledgeChunks(company.knowledge);
    let successCount = 0;
    let failureCount = 0;
    
    // Process each knowledge chunk
    for (const chunk of chunks) {
      try {
        // Generate embedding
        const embedding = await this.generateEmbedding(chunk.text);
        console.log('Embedding successful!');
        
        // Store embedding in database
        const { error } = await supabase
          .from('company_embeddings')
          .upsert({
            company_id: companyId,
            chunk_type: chunk.type,
            content: chunk.text,
            embedding: embedding,
            created_at: new Date()
          });
        
        if (error) {
          console.error('Error storing embedding:', error);
          failureCount++;
        } else {
          successCount++;
        }
      } catch (error) {
        console.error('Error processing chunk:', error);
        failureCount++;
      }
    }
    
    // Update the company knowledge in the main record
    const { error: updateError } = await supabase
      .from('companies')
      .update({ 
        knowledge: company.knowledge,
        knowledge_updated_at: new Date()
      })
      .eq('id', companyId);
      
    if (updateError) {
      console.error('Error updating company knowledge:', updateError);
      throw updateError;
    }
    
    // Only report success if all items were saved successfully
    if (failureCount > 0) {
      throw new Error(`Failed to store ${failureCount} out of ${chunks.length} knowledge chunks`);
    }
    
    console.log(`Successfully stored ${successCount} company knowledge embeddings`);
    return true;
  } catch (error) {
    console.error('Failed to store company knowledge:', error);
    throw error;
  }
}

// Add diagnostic function to verify knowledge storage
async verifyCompanyKnowledge(companyId: string) {
  console.log('Verifying knowledge for company:', companyId);
  
  try {
    // Check the companies table, knowledge column
    const { data: data1, error: error1 } = await supabase
      .from('companies')
      .select('knowledge')
      .eq('id', companyId)
      .single();
      
    console.log('Companies table, knowledge column:', !!data1?.knowledge);
    
    // Check the companies table, ai_knowledge column
    const { data: data2, error: error2 } = await supabase
      .from('companies')
      .select('ai_knowledge')
      .eq('id', companyId)
      .single();
      
    console.log('Companies table, ai_knowledge column:', !!data2?.ai_knowledge);
    
    // Check company_settings table if it exists
    try {
      const { data: data3, error: error3 } = await supabase
        .from('company_settings')
        .select('ai_knowledge')
        .eq('company_id', companyId)
        .single();
        
      console.log('Company_settings table, ai_knowledge column:', !!data3?.ai_knowledge);
    } catch {
      console.log('Company_settings table does not exist or is not accessible');
    }
    
    // Return comprehensive results
    return {
      companiesTable: {
        knowledge: data1?.knowledge,
        ai_knowledge: data2?.ai_knowledge
      }
    };
  } catch (err) {
    console.error('Error in knowledge verification:', err);
    return null;
  }
} 