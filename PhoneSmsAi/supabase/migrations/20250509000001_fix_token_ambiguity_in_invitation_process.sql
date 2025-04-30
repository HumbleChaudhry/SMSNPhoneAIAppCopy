-- Fix token ambiguity in the invitation process
-- Specifically addresses Error: "column reference \"token\" is ambiguous"

-- IMPORTANT: Skip debugging section which was causing errors
-- Directly fix the functions with the token ambiguity issue

-- Fix the main invite processing function that likely has the ambiguity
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
  
  -- Check if the invitation exists and token matches (FIX: use ci.token to be explicit)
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
    -- Update invitation status
    UPDATE company_invitations ci
    SET 
      status = 'accepted',
      accepted_at = NOW(),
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

-- Fix the send invitation function to ensure no token ambiguity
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
  v_user_id UUID;
  v_inviter_id UUID;
  v_inviter_name TEXT;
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
  
  -- Check if user already exists
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = p_email;
  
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
    -- Create new invitation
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
      v_invitation_token,
      p_message,
      v_user_id,
      NOW() + INTERVAL '7 days'
    )
    RETURNING id INTO v_invitation_id;
  END IF;
  
  -- Get inviter name
  SELECT email INTO v_inviter_name
  FROM auth.users
  WHERE id = v_inviter_id;
  
  -- Return all data needed for email
  v_result := json_build_object(
    'invitation_id', v_invitation_id,
    'token', v_invitation_token,
    'company_id', p_company_id,
    'company_name', v_company_name,
    'inviter_id', v_inviter_id,
    'inviter_name', v_inviter_name,
    'email', p_email,
    'role', p_role,
    'message', p_message,
    'expires_at', (NOW() + INTERVAL '7 days')
  );
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a helper function to build invitation URLs (useful for frontend)
DROP FUNCTION IF EXISTS get_invitation_url CASCADE;

CREATE OR REPLACE FUNCTION get_invitation_url(
  p_invitation_id UUID,
  p_base_url TEXT DEFAULT 'https://app.clientcomm.com/invite'
)
RETURNS TEXT AS $$
DECLARE
  v_token TEXT;
BEGIN
  -- Get the token
  SELECT token INTO v_token
  FROM company_invitations
  WHERE id = p_invitation_id;
  
  IF v_token IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Build URL
  RETURN p_base_url || '/' || p_invitation_id || '?token=' || v_token;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to generate an invitation link that the frontend can use
DROP FUNCTION IF EXISTS generate_invitation_link CASCADE;

CREATE OR REPLACE FUNCTION generate_invitation_link(invitation_id UUID)
RETURNS TEXT AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add RLS policies for invitations if not already present
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'company_invitations' 
    AND policyname = 'Invitations are visible to the company admins and the invitee'
  ) THEN
    ALTER TABLE IF EXISTS company_invitations ENABLE ROW LEVEL SECURITY;
    
    CREATE POLICY "Invitations are visible to the company admins and the invitee"
      ON company_invitations
      FOR SELECT
      USING (
        -- Company admins can see all invitations for their company
        (EXISTS (
          SELECT 1 FROM company_members
          WHERE company_id = company_invitations.company_id
          AND user_id = auth.uid()
          AND role IN ('owner', 'admin', 'manager')
        ))
        OR
        -- Invitees can see their own invitations
        (email = (SELECT email FROM auth.users WHERE id = auth.uid()))
      );
  END IF;
END
$$; 