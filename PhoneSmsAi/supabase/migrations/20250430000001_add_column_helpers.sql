-- Add helper functions for column management

-- Function to check if a column exists in a table
CREATE OR REPLACE FUNCTION check_column_exists(
  p_table_name TEXT,
  p_column_name TEXT
) RETURNS BOOLEAN AS $$
DECLARE
  v_exists BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = p_table_name
      AND column_name = p_column_name
  ) INTO v_exists;
  
  RETURN v_exists;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to add a column if it doesn't exist
CREATE OR REPLACE FUNCTION add_column_if_not_exists(
  p_table_name TEXT,
  p_column_name TEXT,
  p_column_type TEXT
) RETURNS VOID AS $$
BEGIN
  IF NOT check_column_exists(p_table_name, p_column_name) THEN
    EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS %I %s', 
                  p_table_name, p_column_name, p_column_type);
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 