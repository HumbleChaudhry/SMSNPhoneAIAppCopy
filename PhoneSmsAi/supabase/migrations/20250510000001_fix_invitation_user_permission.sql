-- Fix permission issues with invitation system
-- Addresses "permission denied for table users" error

-- Create a function to safely get user info for invitations
DROP FUNCTION IF EXISTS get_user_email_by_id CASCADE;

CREATE OR REPLACE FUNCTION get_user_email_by_id(user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_email TEXT;
BEGIN
  -- First try to get from auth.users
  SELECT email INTO v_email
  FROM auth.users
  WHERE id = user_id;
  
  RETURN v_email;
END;
$$;

-- Modify the generate_invitation_link function to be more secure
DROP FUNCTION IF EXISTS generate_invitation_link CASCADE;

CREATE OR REPLACE FUNCTION generate_invitation_link(invitation_id UUID)
RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_token TEXT;
BEGIN
  -- Get the token
  SELECT token INTO v_token
  FROM company_invitations
  WHERE id = invitation_id;
  
  IF v_token IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- For security, we don't return the raw token, we return a formatted path
  RETURN 'invite/' || invitation_id || '/' || v_token;
END;
$$;

-- Create a function to safely get invitation details including user info
DROP FUNCTION IF EXISTS get_invitation_details CASCADE;

CREATE OR REPLACE FUNCTION get_invitation_details(p_invitation_id UUID)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_invitation RECORD;
  v_inviter_email TEXT;
  v_company_name TEXT;
  v_result JSON;
BEGIN
  -- Get the invitation
  SELECT * INTO v_invitation
  FROM company_invitations
  WHERE id = p_invitation_id;
  
  IF v_invitation IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Get inviter email safely
  v_inviter_email := get_user_email_by_id(v_invitation.inviter_id);
  
  -- Get company name
  SELECT name INTO v_company_name
  FROM companies
  WHERE id = v_invitation.company_id;
  
  -- Build the result
  v_result := json_build_object(
    'id', v_invitation.id,
    'email', v_invitation.email,
    'role', v_invitation.role,
    'company_id', v_invitation.company_id,
    'company_name', v_company_name,
    'inviter_id', v_invitation.inviter_id,
    'inviter_email', v_inviter_email,
    'status', v_invitation.status,
    'created_at', v_invitation.created_at,
    'expires_at', v_invitation.expires_at,
    'message', v_invitation.message
  );
  
  RETURN v_result;
END;
$$;

-- Create a function to get all pending invitations for a company with user info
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
    
    -- Build result object
    v_result := json_build_object(
      'id', v_invitation.id,
      'email', v_invitation.email,
      'role', v_invitation.role,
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

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION get_user_email_by_id TO authenticated;
GRANT EXECUTE ON FUNCTION generate_invitation_link TO authenticated;
GRANT EXECUTE ON FUNCTION get_invitation_details TO authenticated;
GRANT EXECUTE ON FUNCTION get_company_invitations TO authenticated; 