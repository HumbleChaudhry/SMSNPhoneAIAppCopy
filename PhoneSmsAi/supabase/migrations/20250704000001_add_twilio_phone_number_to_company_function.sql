-- Add twilio_phone_number to the company creation function

-- Drop the old function if it exists
DROP FUNCTION IF EXISTS public.create_company_with_membership(TEXT, TEXT, JSONB, JSONB, TEXT, TEXT, TEXT, TEXT, TEXT);

-- Create the function with added twilio_phone_number support
CREATE OR REPLACE FUNCTION public.create_company_with_membership(
  p_name TEXT,
  p_status TEXT DEFAULT 'active',
  p_metrics JSONB DEFAULT '{"clientCount": 0, "messageCount": 0, "generatorCount": 0}'::jsonb,
  p_settings JSONB DEFAULT '{}'::jsonb,
  p_phone TEXT DEFAULT NULL,
  p_address TEXT DEFAULT NULL,
  p_city TEXT DEFAULT NULL,
  p_country TEXT DEFAULT NULL,
  p_business_hours TEXT DEFAULT NULL,
  p_twilio_phone_number TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_user_id UUID;
  v_company_id UUID;
  v_sql TEXT;
  v_columns TEXT;
  v_values TEXT;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  -- Create base SQL for essential fields we know exist
  v_columns := 'name, user_id, owner_id, status, metrics, settings';
  v_values := quote_literal(p_name) || ', ' || 
              quote_literal(v_user_id) || ', ' || 
              quote_literal(v_user_id) || ', ' || 
              quote_literal(p_status) || ', ' || 
              quote_literal(p_metrics) || ', ' || 
              quote_literal(p_settings);
  
  -- Add optional fields only if they exist in the table
  -- Phone
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'phone'
  ) THEN
    v_columns := v_columns || ', phone';
    v_values := v_values || ', ' || COALESCE(quote_literal(p_phone), 'NULL');
  END IF;
  
  -- Address
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'address'
  ) THEN
    v_columns := v_columns || ', address';
    v_values := v_values || ', ' || COALESCE(quote_literal(p_address), 'NULL');
  END IF;
  
  -- City
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'city'
  ) THEN
    v_columns := v_columns || ', city';
    v_values := v_values || ', ' || COALESCE(quote_literal(p_city), 'NULL');
  END IF;
  
  -- Country
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'country'
  ) THEN
    v_columns := v_columns || ', country';
    v_values := v_values || ', ' || COALESCE(quote_literal(p_country), 'NULL');
  END IF;
  
  -- Business hours
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'business_hours'
  ) THEN
    v_columns := v_columns || ', business_hours';
    v_values := v_values || ', ' || COALESCE(quote_literal(p_business_hours), 'NULL');
  END IF;
  
  -- Twilio phone number
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'twilio_phone_number'
  ) THEN
    v_columns := v_columns || ', twilio_phone_number';
    v_values := v_values || ', ' || COALESCE(quote_literal(p_twilio_phone_number), 'NULL');
  END IF;
  
  -- Build the final dynamic SQL
  v_sql := 'INSERT INTO companies(' || v_columns || ') VALUES (' || v_values || ') RETURNING id';
  
  -- Execute the dynamic SQL
  EXECUTE v_sql INTO v_company_id;
  
  -- Create membership
  BEGIN
    -- First try to use the safe function if it exists
    PERFORM safe_create_company_membership(v_company_id, v_user_id, 'owner');
  EXCEPTION 
    WHEN undefined_function THEN
      -- If the function doesn't exist, insert directly
      INSERT INTO company_members(company_id, user_id, role)
      VALUES (v_company_id, v_user_id, 'owner')
      ON CONFLICT (company_id, user_id) DO NOTHING;
  END;
  
  RETURN v_company_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Make the function available to authenticated users
GRANT EXECUTE ON FUNCTION public.create_company_with_membership TO authenticated; 