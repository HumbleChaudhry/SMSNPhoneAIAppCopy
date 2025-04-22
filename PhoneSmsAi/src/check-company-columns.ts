import { supabase } from '../lib/supabase';

const checkCompanyColumns = async () => {
  try {
    console.log('Checking companies table columns...');
    
    // Query the information schema to get column names
    const { data, error } = await supabase
      .from('information_schema.columns')
      .select('column_name')
      .eq('table_name', 'companies')
      .eq('table_schema', 'public');
    
    if (error) {
      console.error('Error fetching columns:', error);
      throw error;
    }
    
    console.log('Companies table columns:', data?.map(col => col.column_name));
    return data;
  } catch (error) {
    console.error('Failed to check columns:', error);
    throw error;
  }
};

// Execute the function
checkCompanyColumns().catch(console.error); 