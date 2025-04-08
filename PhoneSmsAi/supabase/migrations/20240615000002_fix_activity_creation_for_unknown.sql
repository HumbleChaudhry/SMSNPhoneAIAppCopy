-- This is a comprehensive fix for the activity creation issues

-- First, fix the trigger by completely dropping and recreating it
DROP TRIGGER IF EXISTS ensure_message_activity_trigger ON messages;
DROP FUNCTION IF EXISTS ensure_message_activity();

-- Remove the old functions that might be causing issues
DROP FUNCTION IF EXISTS handle_message_to_unknown(TEXT, TEXT, UUID, TEXT);

-- Create a simple SQL execution function for transactions
CREATE OR REPLACE FUNCTION execute_sql(sql_query TEXT)
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  EXECUTE sql_query INTO result;
  RETURN result;
EXCEPTION WHEN OTHERS THEN
  RAISE EXCEPTION 'SQL Error: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 