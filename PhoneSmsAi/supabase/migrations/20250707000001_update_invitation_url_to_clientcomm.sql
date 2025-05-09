-- Update the invitation URL to use clientcomm.app (without www)
-- This makes the URLs cleaner and more consistent with the brand

-- Update the format_invitation_email_data function
CREATE OR REPLACE FUNCTION public.format_invitation_email_data(
  p_invitation_id UUID,
  p_token TEXT,
  p_company_name TEXT,
  p_inviter_email TEXT,
  p_role TEXT DEFAULT 'member'
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_invitation_link TEXT;
  v_result JSONB;
BEGIN
  -- Generate proper invitation link with updated URL (removed www)
  v_invitation_link := 'https://clientcomm.app/invite/' || p_invitation_id::TEXT || '/' || p_token::TEXT;
  
  -- Format the data as JSON
  v_result := jsonb_build_object(
    'invitation_link', v_invitation_link,
    'company_name', p_company_name,
    'inviter_email', p_inviter_email,
    'role', p_role
  );
  
  RETURN v_result;
END;
$$;

-- Update the send_company_invitation function
DROP FUNCTION IF EXISTS public.send_company_invitation(UUID, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.send_company_invitation(
  p_company_id UUID,
  p_email TEXT,
  p_role TEXT DEFAULT 'member',
  p_message TEXT DEFAULT NULL,
  p_base_url TEXT DEFAULT 'https://clientcomm.app/invite'
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_name TEXT;
  v_user_id UUID;
  v_user_email TEXT;
  v_token TEXT;
  v_invitation_id UUID;
  v_invitation_token TEXT;
  v_invitation_data JSONB;
  v_invite_link TEXT;
BEGIN
  -- Get the current user ID
  v_user_id := auth.uid();
  
  -- Check if user is authorized to invite for this company
  PERFORM check_company_member_permission(v_user_id, p_company_id, ARRAY['owner', 'admin', 'manager']);
  
  -- Get company name
  SELECT name INTO v_company_name FROM companies WHERE id = p_company_id;
  IF v_company_name IS NULL THEN
    RAISE EXCEPTION 'Company not found';
  END IF;
  
  -- Get user email
  SELECT email INTO v_user_email FROM auth.users WHERE id = v_user_id;
  
  -- Create invitation
  v_token := encode(gen_random_bytes(32), 'hex');
  
  INSERT INTO company_invitations (
    company_id,
    email,
    role,
    message,
    status,
    token,
    created_by
  ) VALUES (
    p_company_id,
    p_email,
    p_role,
    p_message,
    'pending',
    v_token,
    v_user_id
  ) RETURNING id, token INTO v_invitation_id, v_invitation_token;
  
  -- Generate invitation link with new URL (removed www)
  v_invite_link := 'https://clientcomm.app/invite/' || v_invitation_id || '/' || v_invitation_token;
  
  -- Return invitation data
  RETURN jsonb_build_object(
    'success', TRUE,
    'invitation_id', v_invitation_id,
    'token', v_invitation_token,
    'email', p_email,
    'company_id', p_company_id,
    'company_name', v_company_name,
    'role', p_role,
    'invite_link', v_invite_link
  );
END;
$$;

-- Update the handle_new_invitation trigger function
CREATE OR REPLACE FUNCTION public.handle_new_invitation()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_company_name TEXT;
  v_inviter_email TEXT;
  v_invite_link TEXT;
  v_email_data JSONB;
BEGIN
  -- Get company name
  SELECT name INTO v_company_name FROM companies WHERE id = NEW.company_id;
  
  -- Get inviter email
  SELECT email INTO v_inviter_email FROM auth.users WHERE id = NEW.created_by;
  
  -- Generate invitation link with the updated URL (removed www)
  v_invite_link := 'https://clientcomm.app/invite/' || NEW.id || '/' || NEW.token;
  
  -- Format email data
  v_email_data := format_invitation_email_data(
    NEW.id,
    NEW.token,
    v_company_name,
    v_inviter_email,
    NEW.role
  );
  
  -- No need to actually send email here, just update the data format
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't prevent invitation creation
    RAISE WARNING 'Error in handle_new_invitation trigger: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- Create or replace generate_invitation_link function to be consistent
CREATE OR REPLACE FUNCTION generate_invitation_link(invitation_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_token TEXT;
BEGIN
  -- Get the invitation token
  SELECT token INTO v_token
  FROM company_invitations
  WHERE id = invitation_id;
  
  IF v_token IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Return a link format that matches what the frontend expects with updated URL
  RETURN 'https://clientcomm.app/invite/' || invitation_id::TEXT || '/' || v_token;
END;
$$;

-- Make sure the function is accessible to authenticated users
GRANT EXECUTE ON FUNCTION generate_invitation_link(UUID) TO authenticated; 