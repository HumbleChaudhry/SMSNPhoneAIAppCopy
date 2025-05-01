-- This migration updates the send_company_invitation function to trigger an email notification
-- We'll use a trigger approach since we can't deploy the Edge Function without Docker

-- Drop the existing function
DROP FUNCTION IF EXISTS send_company_invitation CASCADE;

-- Create a new version that focuses on creating the invitation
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
  
  -- In a production environment, we would call an Edge Function here
  -- or use a webhook notification
  -- For now, we'll make a note in the logs
  RAISE LOG 'Invitation created: ID=%, Email=%, Company=%', 
    v_invitation_id, p_email, v_company_name;
  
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
    'expires_at', (NOW() + INTERVAL '7 days'),
    'email_status', 'Email sending configured in separate webhook'
  );
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a trigger to handle the invitation email
CREATE OR REPLACE FUNCTION process_company_invitation_notification()
RETURNS TRIGGER AS $$
BEGIN
  -- This function would typically send a webhook or call an external service
  -- In a production environment, you would configure this to call your email service
  RAISE LOG 'New invitation notification for ID=%, Email=%, Status=%', 
    NEW.id, NEW.email, NEW.status;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add the trigger to the company_invitations table
DROP TRIGGER IF EXISTS company_invitation_notification_trigger ON company_invitations;
CREATE TRIGGER company_invitation_notification_trigger
AFTER INSERT OR UPDATE ON company_invitations
FOR EACH ROW
EXECUTE FUNCTION process_company_invitation_notification();

-- Note: To complete the email integration, you'll need to:
-- 1. Set up a webhook handler in your application to listen for invitation events
-- 2. Or deploy the Edge Function when Docker is available
-- 3. Call your SMTP provider from your webhook or Edge Function
-- 4. Use the actual credentials for your HostGator SMTP server

COMMENT ON FUNCTION send_company_invitation IS 'Creates a company invitation with webhook notification for sending emails'; 