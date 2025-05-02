-- Migration to fix invitation management functions by dropping and recreating them

-- First drop the existing functions if they exist
DROP FUNCTION IF EXISTS get_invitation_by_token(UUID, TEXT);
DROP FUNCTION IF EXISTS accept_company_invitation(UUID, TEXT);
DROP FUNCTION IF EXISTS reject_company_invitation(UUID, TEXT);
DROP FUNCTION IF EXISTS get_my_invitations();
DROP FUNCTION IF EXISTS check_for_invitations();

-- Function to check invitation details by token
CREATE OR REPLACE FUNCTION get_invitation_by_token(
  p_invitation_id UUID,
  p_token TEXT
) RETURNS JSONB AS $$
DECLARE
  v_invitation JSONB;
BEGIN
  -- Get the invitation details
  SELECT jsonb_build_object(
    'id', id,
    'token', token,
    'company_id', company_id,
    'company_name', (SELECT name FROM companies WHERE id = company_id),
    'email', email,
    'role', role,
    'inviter_email', (SELECT get_user_email_by_id(inviter_id)),
    'status', status,
    'message', message,
    'created_at', created_at,
    'expires_at', expires_at
  ) INTO v_invitation
  FROM company_invitations
  WHERE id = p_invitation_id
  AND token = p_token
  AND expires_at > NOW()
  AND status = 'pending';
  
  RETURN v_invitation;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to accept an invitation
CREATE OR REPLACE FUNCTION accept_company_invitation(
  p_invitation_id UUID,
  p_token TEXT
) RETURNS JSONB AS $$
DECLARE
  v_user_id UUID;
  v_company_id UUID;
  v_role TEXT;
  v_email TEXT;
  v_result JSONB;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be logged in to accept an invitation';
  END IF;
  
  -- Check if invitation exists and is valid
  SELECT 
    company_id, 
    role,
    email
  INTO 
    v_company_id, 
    v_role,
    v_email
  FROM company_invitations
  WHERE id = p_invitation_id
  AND token = p_token
  AND expires_at > NOW()
  AND status = 'pending';
  
  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired invitation';
  END IF;
  
  -- Verify the user email matches the invitation
  DECLARE
    v_user_email TEXT;
  BEGIN
    v_user_email := get_user_email_by_id(v_user_id);
    
    -- Only check if the invitation has an email specified
    IF v_email IS NOT NULL AND v_email != '' AND v_email != v_user_email THEN
      RAISE EXCEPTION 'This invitation is for a different email address: %', v_email;
    END IF;
  END;
  
  -- Check if the user is already a member of this company
  IF EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = v_company_id
    AND user_id = v_user_id
  ) THEN
    -- Update membership if role is different
    UPDATE company_members
    SET role = v_role
    WHERE company_id = v_company_id
    AND user_id = v_user_id
    AND role != v_role;
    
    -- Mark invitation as accepted
    UPDATE company_invitations
    SET 
      status = 'accepted',
      updated_at = NOW()
    WHERE id = p_invitation_id;
    
    SELECT jsonb_build_object(
      'success', true,
      'message', 'You were already a member of this company. Your role has been updated.',
      'company_id', v_company_id,
      'role', v_role
    ) INTO v_result;
  ELSE
    -- Add user to company members
    INSERT INTO company_members (
      company_id,
      user_id,
      role
    ) VALUES (
      v_company_id,
      v_user_id,
      v_role
    );
    
    -- Mark invitation as accepted
    UPDATE company_invitations
    SET 
      status = 'accepted',
      updated_at = NOW()
    WHERE id = p_invitation_id;
    
    SELECT jsonb_build_object(
      'success', true,
      'message', 'Invitation accepted. You are now a member of this company.',
      'company_id', v_company_id,
      'role', v_role
    ) INTO v_result;
  END IF;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to reject an invitation
CREATE OR REPLACE FUNCTION reject_company_invitation(
  p_invitation_id UUID,
  p_token TEXT
) RETURNS JSONB AS $$
DECLARE
  v_result JSONB;
BEGIN
  -- Check if invitation exists and is valid
  IF NOT EXISTS (
    SELECT 1
    FROM company_invitations
    WHERE id = p_invitation_id
    AND token = p_token
    AND expires_at > NOW()
    AND status = 'pending'
  ) THEN
    RAISE EXCEPTION 'Invalid or expired invitation';
  END IF;
  
  -- Mark invitation as rejected
  UPDATE company_invitations
  SET 
    status = 'rejected',
    updated_at = NOW()
  WHERE id = p_invitation_id
  AND token = p_token;
  
  SELECT jsonb_build_object(
    'success', true,
    'message', 'Invitation rejected.'
  ) INTO v_result;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get active invitations for current user
CREATE OR REPLACE FUNCTION get_my_invitations() RETURNS JSONB[] AS $$
DECLARE
  v_user_email TEXT;
  v_invitations JSONB[];
BEGIN
  -- Get current user's email
  v_user_email := get_user_email_by_id(auth.uid());
  
  IF v_user_email IS NULL THEN
    RAISE EXCEPTION 'Unable to determine your email address';
  END IF;
  
  -- Get all active invitations for this email
  SELECT array_agg(
    jsonb_build_object(
      'id', ci.id,
      'token', ci.token,
      'company_id', ci.company_id,
      'company_name', c.name,
      'role', ci.role,
      'inviter_email', get_user_email_by_id(ci.inviter_id),
      'created_at', ci.created_at,
      'expires_at', ci.expires_at,
      'message', ci.message
    )
  )
  INTO v_invitations
  FROM company_invitations ci
  JOIN companies c ON ci.company_id = c.id
  WHERE ci.email = v_user_email
  AND ci.status = 'pending'
  AND ci.expires_at > NOW();
  
  RETURN v_invitations;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add a function to notify when a user logs in about pending invitations
CREATE OR REPLACE FUNCTION check_for_invitations() RETURNS JSONB AS $$
DECLARE
  v_user_email TEXT;
  v_pending_count INTEGER;
  v_result JSONB;
BEGIN
  -- Get current user's email
  v_user_email := get_user_email_by_id(auth.uid());
  
  IF v_user_email IS NULL THEN
    RETURN jsonb_build_object('has_invitations', false);
  END IF;
  
  -- Count pending invitations
  SELECT COUNT(*)
  INTO v_pending_count
  FROM company_invitations
  WHERE email = v_user_email
  AND status = 'pending'
  AND expires_at > NOW();
  
  SELECT jsonb_build_object(
    'has_invitations', v_pending_count > 0,
    'count', v_pending_count
  ) INTO v_result;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 