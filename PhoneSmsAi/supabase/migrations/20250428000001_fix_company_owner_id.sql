-- Fix create_company_with_membership function to properly handle owner_id

DO $$
BEGIN
  -- Drop function if it exists to ensure we get the latest version
  DROP FUNCTION IF EXISTS create_company_with_membership(TEXT, TEXT, JSONB, JSONB, TEXT, TEXT, TEXT);

  -- Create the function
  CREATE FUNCTION create_company_with_membership(
    p_name TEXT,
    p_status TEXT DEFAULT 'active',
    p_metrics JSONB DEFAULT '{"clientCount": 0, "messageCount": 0, "generatorCount": 0}'::jsonb,
    p_settings JSONB DEFAULT '{}'::jsonb,
    p_phone TEXT DEFAULT NULL,
    p_address TEXT DEFAULT NULL,
    p_business_hours TEXT DEFAULT NULL
  ) RETURNS UUID AS $func$
  DECLARE
    v_user_id UUID;
    v_company_id UUID;
  BEGIN
    -- Get current user ID
    v_user_id := auth.uid();
    
    -- Insert company with owner_id set to current user
    INSERT INTO companies(
      name, 
      user_id,
      owner_id, -- Add owner_id field
      status, 
      metrics, 
      settings,
      phone,
      address,
      business_hours
    )
    VALUES (
      p_name, 
      v_user_id,
      v_user_id, -- Set owner_id to current user
      p_status, 
      p_metrics, 
      p_settings,
      p_phone,
      p_address,
      p_business_hours
    )
    RETURNING id INTO v_company_id;
    
    -- Create membership (we'll use safe_create_company_membership if it exists, otherwise directly insert)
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
  $func$ LANGUAGE plpgsql SECURITY DEFINER;
END
$$; 