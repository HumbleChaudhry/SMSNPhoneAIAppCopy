-- This migration removes the placeholder email notification logic
-- We'll rely on the Edge Function being called directly from the frontend

-- Drop the placeholder trigger function
DROP TRIGGER IF EXISTS company_invitation_notification_trigger ON company_invitations;
DROP FUNCTION IF EXISTS process_company_invitation_notification;

-- Drop the existing function
DROP FUNCTION IF EXISTS send_company_invitation CASCADE;

-- Create a clean version focused only on creating the invitation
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
  v_inviter_email TEXT;
  v_result JSON;
BEGIN
  -- Get current user as inviter
  v_inviter_id := auth.uid();
  
  -- Get inviter email
  v_inviter_email := get_user_email_by_id(v_inviter_id);
  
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
  
  -- Generate token (simple, secure random string)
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
      expires_at = NOW() + INTERVAL '7 days'
    WHERE company_id = p_company_id AND email = p_email AND status = 'pending'
    RETURNING id INTO v_invitation_id;
  ELSE
    -- Create new invitation
    INSERT INTO company_invitations (
      company_id,
      email,
      role,
      inviter_id,
      token,
      message,
      expires_at,
      name,
      status
    ) VALUES (
      p_company_id,
      p_email,
      p_role,
      v_inviter_id,
      v_invitation_token,
      p_message,
      NOW() + INTERVAL '7 days',
      p_message,  -- Use message as name
      'pending'
    )
    RETURNING id INTO v_invitation_id;
  END IF;
  
  -- Return all data needed for frontend
  v_result := json_build_object(
    'invitation_id', v_invitation_id,
    'token', v_invitation_token,
    'company_id', p_company_id,
    'company_name', v_company_name,
    'inviter_id', v_inviter_id,
    'inviter_email', v_inviter_email,
    'email', p_email,
    'role', p_role,
    'message', p_message,
    'expires_at', (NOW() + INTERVAL '7 days')
  );
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION send_company_invitation IS 'Creates a company invitation with the necessary token information'; 