import { supabase } from '../lib/supabase';

interface ColumnInfo {
  column_name: string;
  data_type: string;
  is_nullable: boolean;
  column_default: string | null;
}

const inspectCompaniesTable = async () => {
  try {
    console.log('Inspecting companies table structure...');
    
    // Call our custom RPC function
    const { data, error } = await supabase.rpc<ColumnInfo[]>('get_table_columns', {
      p_table_name: 'companies'
    });
    
    if (error) {
      console.error('Error inspecting table:', error);
      throw error;
    }
    
    // Print full structure
    console.log('Companies table structure:', data);
    
    // Print not nullable columns without defaults
    const requiredColumns = data.filter((col: ColumnInfo) => !col.is_nullable && col.column_default === null);
    console.log('\nRequired columns (not nullable without defaults):', 
      requiredColumns.map((col: ColumnInfo) => `${col.column_name} (${col.data_type})`));
    
    return data;
  } catch (error) {
    console.error('Failed to inspect table:', error);
    throw error;
  }
};

// Execute the function
inspectCompaniesTable().catch(console.error); 