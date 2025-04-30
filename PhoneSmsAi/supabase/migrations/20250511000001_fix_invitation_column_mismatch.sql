-- Fix the error: "column \"user_id\" of relation \"company_invitations\" does not exist"
-- This migration corrects the functions trying to use a non-existent column

-- First, modify the send_company_invitation function to use correct columns
DROP FUNCTION IF EXISTS send_company_invitation CASCADE;

CREATE OR REPLACE FUNCTION send_company_invitation(
  p_company_id UUID,
  p_email TEXT,
  p_role TEXT DEFAULT 'member',
  p_message TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  v_invitation_id UUID;
  v_invitation_token TEXT;
  v_inviter_id UUID;
  v_company_name TEXT;
  v_result JSON;
BEGIN
  -- Get current user as inviter
  v_inviter_id := auth.uid();
  
  -- Get company name
  SELECT name INTO v_company_name
  FROM companies
  WHERE id = p_company_id;
  
  IF v_company_name IS NULL THEN
    RAISE EXCEPTION 'Company does not exist';
  END IF;
  
  -- Check permissions (must be owner or admin)
  IF NOT EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = p_company_id 
    AND user_id = v_inviter_id
    AND role IN ('owner', 'admin', 'manager')
  ) THEN
    RAISE EXCEPTION 'You do not have permission to invite users to this company';
  END IF;
  
  -- Generate token
  v_invitation_token := encode(gen_random_bytes(24), 'hex');
  
  -- Check if an invitation already exists
  IF EXISTS (
    SELECT 1 FROM company_invitations
    WHERE company_id = p_company_id AND email = p_email AND status = 'pending'
  ) THEN
    -- Update existing invitation
    UPDATE company_invitations
    SET 
      role = p_role,
      inviter_id = v_inviter_id,
      token = v_invitation_token,
      message = p_message,
      updated_at = NOW(),
      expires_at = NOW() + INTERVAL '7 days'
    WHERE company_id = p_company_id AND email = p_email AND status = 'pending'
    RETURNING id INTO v_invitation_id;
  ELSE
    -- Create new invitation - FIXED: removed non-existent user_id column
    INSERT INTO company_invitations (
      company_id,
      email,
      role,
      inviter_id,
      token,
      message,
      expires_at,
      name,  -- Using name instead of no column
      status
    ) VALUES (
      p_company_id,
      p_email,
      p_role,
      v_inviter_id,
      v_invitation_token,
      p_message,
      NOW() + INTERVAL '7 days',
      p_message,  -- Store additional info in name if provided
      'pending'
    )
    RETURNING id INTO v_invitation_id;
  END IF;
  
  -- Return all data needed for email and URL generation
  v_result := json_build_object(
    'invitation_id', v_invitation_id,
    'token', v_invitation_token,
    'company_id', p_company_id,
    'company_name', v_company_name,
    'inviter_id', v_inviter_id,
    'email', p_email,
    'role', p_role,
    'message', p_message,
    'expires_at', (NOW() + INTERVAL '7 days')
  );
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fix process_company_invitation to use accepted_by instead of non-existent user_id
DROP FUNCTION IF EXISTS process_company_invitation CASCADE;

CREATE OR REPLACE FUNCTION process_company_invitation(
  p_invitation_id UUID,
  p_token TEXT,
  p_action TEXT
)
RETURNS UUID AS $$
DECLARE
  v_company_id UUID;
  v_user_id UUID;
  v_role TEXT;
  v_email TEXT;
  v_valid BOOLEAN;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  -- Check if the invitation exists and token matches
  SELECT 
    ci.company_id, 
    ci.role,
    ci.email,
    (ci.token = p_token AND ci.status = 'pending' AND ci.expires_at > NOW())
  INTO 
    v_company_id, 
    v_role,
    v_email,
    v_valid
  FROM company_invitations ci
  WHERE ci.id = p_invitation_id;
  
  -- If invitation isn't valid, raise exception
  IF v_valid IS NOT TRUE THEN
    RAISE EXCEPTION 'Invalid or expired invitation';
  END IF;
  
  -- Check email matches current user (if we have the user id)
  IF v_user_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM auth.users
      WHERE id = v_user_id AND email = v_email
    ) THEN
      RAISE EXCEPTION 'This invitation is for a different email address';
    END IF;
  END IF;
  
  -- Process based on action
  IF p_action = 'accept' THEN
    -- Update invitation status - use accepted_by instead of user_id
    UPDATE company_invitations ci
    SET 
      status = 'accepted',
      accepted_at = NOW(),
      accepted_by = v_user_id, -- Correctly using accepted_by
      updated_at = NOW()
    WHERE ci.id = p_invitation_id;
    
    -- Create membership
    INSERT INTO company_members (company_id, user_id, role)
    VALUES (v_company_id, v_user_id, v_role)
    ON CONFLICT (company_id, user_id) 
    DO UPDATE SET role = v_role;
    
  ELSIF p_action = 'decline' THEN
    -- Update invitation status
    UPDATE company_invitations ci
    SET 
      status = 'declined',
      updated_at = NOW()
    WHERE ci.id = p_invitation_id;
  ELSE
    RAISE EXCEPTION 'Invalid action. Use "accept" or "decline"';
  END IF;
  
  RETURN v_company_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Also fix get_company_invitations function to not reference user_id
DROP FUNCTION IF EXISTS get_company_invitations CASCADE;

CREATE OR REPLACE FUNCTION get_company_invitations(p_company_id UUID)
RETURNS SETOF JSON
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_invitation RECORD;
  v_inviter_email TEXT;
  v_invitation_link TEXT;
  v_result JSON;
BEGIN
  -- Check if user has permission to see invitations
  IF NOT EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = p_company_id
    AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'You do not have permission to view invitations for this company';
  END IF;
  
  -- Get all pending invitations
  FOR v_invitation IN 
    SELECT * FROM company_invitations
    WHERE company_id = p_company_id AND status = 'pending'
  LOOP
    -- Get inviter email safely
    v_inviter_email := get_user_email_by_id(v_invitation.inviter_id);
    
    -- Generate invitation link
    v_invitation_link := generate_invitation_link(v_invitation.id);
    
    -- Build result object - NOT including any reference to user_id
    v_result := json_build_object(
      'id', v_invitation.id,
      'email', v_invitation.email,
      'role', v_invitation.role,
      'name', v_invitation.name,
      'inviter_email', v_inviter_email,
      'status', v_invitation.status,
      'created_at', v_invitation.created_at,
      'expires_at', v_invitation.expires_at,
      'message', v_invitation.message,
      'invitation_link', v_invitation_link
    );
    
    RETURN NEXT v_result;
  END LOOP;
  
  RETURN;
END;
$$; 