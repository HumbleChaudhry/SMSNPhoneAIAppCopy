-- Fix ambiguous token column reference in the invitation process
-- This addresses the error: "column reference "token" is ambiguous"

-- First, identify the problematic function or trigger
DO $$
DECLARE
  function_list TEXT;
BEGIN
  -- Get a list of functions that use 'token' as a parameter name and also have a table with a token column
  SELECT string_agg(routine_name, ', ') INTO function_list
  FROM information_schema.routines r
  WHERE routine_type = 'FUNCTION'
    AND routine_schema = 'public'
    AND EXISTS (
      SELECT 1 FROM information_schema.parameters p
      WHERE p.specific_name = r.specific_name
        AND p.parameter_name = 'token'
    )
    AND routine_definition ILIKE '%token%';

  RAISE NOTICE 'Functions potentially using ambiguous token reference: %', function_list;
END $$;

-- Drop and recreate the invitation acceptance function with qualified column references
DROP FUNCTION IF EXISTS accept_company_invitation(UUID, TEXT);

CREATE OR REPLACE FUNCTION accept_company_invitation(p_invitation_id UUID, p_token TEXT)
RETURNS UUID AS $$
DECLARE
  v_company_id UUID;
  v_user_id UUID;
  v_role TEXT;
  v_valid BOOLEAN;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  -- Check if the invitation exists and the token matches
  SELECT 
    ci.company_id, 
    ci.role,
    ci.token = p_token AND ci.status = 'pending' AND ci.expires_at > NOW()
  INTO 
    v_company_id, 
    v_role,
    v_valid
  FROM company_invitations ci
  WHERE ci.id = p_invitation_id;
  
  -- If the invitation is not valid, raise an exception
  IF v_valid IS NOT TRUE THEN
    RAISE EXCEPTION 'Invalid or expired invitation';
  END IF;
  
  -- Update the invitation status
  UPDATE company_invitations 
  SET 
    status = 'accepted',
    accepted_at = NOW(),
    updated_at = NOW()
  WHERE id = p_invitation_id;
  
  -- Create a company membership
  INSERT INTO company_members (company_id, user_id, role)
  VALUES (v_company_id, v_user_id, v_role)
  ON CONFLICT (company_id, user_id) 
  DO UPDATE SET role = v_role;
  
  RETURN v_company_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Also fix the send_company_invitation function if it has the same issue
DROP FUNCTION IF EXISTS send_company_invitation(UUID, TEXT, TEXT, TEXT);

CREATE OR REPLACE FUNCTION send_company_invitation(
  p_company_id UUID,
  p_email TEXT,
  p_role TEXT DEFAULT 'member',
  p_message TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_invitation_id UUID;
  v_token TEXT;
  v_user_id UUID;
  v_inviter_id UUID;
BEGIN
  -- Get current user ID as inviter
  v_inviter_id := auth.uid();
  
  -- Check if user already exists
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = p_email;
  
  -- Generate a random token
  v_token := encode(gen_random_bytes(24), 'hex');
  
  -- Create the invitation
  INSERT INTO company_invitations (
    company_id,
    email,
    role,
    inviter_id,
    token,
    message,
    user_id,
    expires_at
  ) VALUES (
    p_company_id,
    p_email,
    p_role,
    v_inviter_id,
    v_token,
    p_message,
    v_user_id,
    NOW() + INTERVAL '7 days'
  )
  RETURNING id INTO v_invitation_id;
  
  RETURN v_invitation_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Ensure all other invitation-related functions are also fixed
DROP FUNCTION IF EXISTS get_company_invitation(UUID, TEXT);

CREATE OR REPLACE FUNCTION get_company_invitation(p_invitation_id UUID, p_token TEXT)
RETURNS TABLE (
  id UUID,
  company_id UUID,
  company_name TEXT,
  inviter_email TEXT,
  role TEXT,
  email TEXT,
  created_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  message TEXT,
  valid BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ci.id,
    ci.company_id,
    c.name AS company_name,
    u.email AS inviter_email,
    ci.role,
    ci.email,
    ci.created_at,
    ci.expires_at,
    ci.message,
    (ci.token = p_token AND ci.status = 'pending' AND ci.expires_at > NOW()) AS valid
  FROM 
    company_invitations ci
    JOIN companies c ON ci.company_id = c.id
    LEFT JOIN auth.users u ON ci.inviter_id = u.id
  WHERE 
    ci.id = p_invitation_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 