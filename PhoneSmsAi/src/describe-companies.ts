import { supabase } from '../lib/supabase';

const describeCompaniesTable = async () => {
  try {
    console.log('Describing companies table...');
    
    // Query to get column information from the information schema
    const { data, error } = await supabase.rpc('describe_table', {
      table_name: 'companies'
    });
    
    if (error) {
      console.error('Error describing table:', error);
      throw error;
    }
    
    console.log('Companies table structure:', data);
    return data;
  } catch (error) {
    console.error('Failed to describe table:', error);
    throw error;
  }
};

// Execute the function
describeCompaniesTable().catch(console.error); 