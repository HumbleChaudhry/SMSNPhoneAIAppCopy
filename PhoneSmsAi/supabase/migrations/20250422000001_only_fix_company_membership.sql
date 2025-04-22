-- This migration only adds functions to fix the company membership duplication issue
-- without modifying any existing policies or structures

-- Safely create the safe_create_company_membership function if it doesn't exist
DO $$
BEGIN
  -- Drop function if it exists to ensure we get the latest version
  DROP FUNCTION IF EXISTS safe_create_company_membership(UUID, UUID, TEXT);

  -- Create function
  CREATE FUNCTION safe_create_company_membership(
    p_company_id UUID,
    p_user_id UUID,
    p_role TEXT DEFAULT 'owner'
  ) RETURNS UUID AS $func$
  DECLARE
    v_existing_id UUID;
    v_new_id UUID;
  BEGIN
    -- First check if this membership already exists
    SELECT id INTO v_existing_id
    FROM company_members
    WHERE company_id = p_company_id AND user_id = p_user_id;
    
    -- If it exists, just return the existing ID
    IF v_existing_id IS NOT NULL THEN
      RETURN v_existing_id;
    END IF;
    
    -- Otherwise, insert a new membership
    INSERT INTO company_members(company_id, user_id, role)
    VALUES (p_company_id, p_user_id, p_role)
    RETURNING id INTO v_new_id;
    
    RETURN v_new_id;
  END;
  $func$ LANGUAGE plpgsql SECURITY DEFINER;
END
$$;

-- Safely create or replace the auto_create_company_membership trigger function
DO $$
BEGIN
  -- Drop function if it exists to ensure we get the latest version
  DROP FUNCTION IF EXISTS auto_create_company_membership() CASCADE;

  -- Create the trigger function
  CREATE FUNCTION auto_create_company_membership()
  RETURNS TRIGGER AS $func$
  BEGIN
    -- Use the safe function to create company membership for the owner
    PERFORM safe_create_company_membership(NEW.id, NEW.user_id, 'owner');
    RETURN NEW;
  END;
  $func$ LANGUAGE plpgsql SECURITY DEFINER;
END
$$;

-- Check if trigger already exists before creating it
DO $$
BEGIN
  -- Drop the trigger if it exists
  DROP TRIGGER IF EXISTS after_company_insert_add_membership ON companies;
  
  -- Create the trigger
  CREATE TRIGGER after_company_insert_add_membership
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_company_membership();
END
$$;

-- Safely create or replace the company creation RPC function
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
    
    -- Insert company
    INSERT INTO companies(
      name, 
      user_id, 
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
      p_status, 
      p_metrics, 
      p_settings,
      p_phone,
      p_address,
      p_business_hours
    )
    RETURNING id INTO v_company_id;
    
    -- Create membership (the trigger should handle this, but just to be safe)
    PERFORM safe_create_company_membership(v_company_id, v_user_id, 'owner');
    
    RETURN v_company_id;
  END;
  $func$ LANGUAGE plpgsql SECURITY DEFINER;
END
$$;

-- Fix any existing companies that don't have proper memberships
DO $$
DECLARE
  company_rec RECORD;
BEGIN
  -- Loop through companies with owners
  FOR company_rec IN 
    SELECT id, user_id FROM companies 
    WHERE user_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM company_members 
      WHERE company_id = companies.id 
      AND user_id = companies.user_id
    )
  LOOP
    -- Create missing memberships
    PERFORM safe_create_company_membership(company_rec.id, company_rec.user_id, 'owner');
  END LOOP;
END;
$$; 