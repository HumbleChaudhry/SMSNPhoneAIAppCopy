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