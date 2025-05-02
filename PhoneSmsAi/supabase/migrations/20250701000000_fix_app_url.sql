-- Update app URL from clientcomm.com to clientcomm.app in all relevant functions and SQL

-- Migration file to update all hardcoded clientcomm.com URLs to clientcomm.app

-- Create or update the format_invitation_email_data function to use correct URL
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
  -- Generate proper invitation link with updated URL
  v_invitation_link := 'https://www.clientcomm.app/invite/' || p_invitation_id::TEXT || '/' || p_token::TEXT;
  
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

-- Update the base URL in send_company_invitation function
DROP FUNCTION IF EXISTS public.send_company_invitation(UUID, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.send_company_invitation(
  p_company_id UUID,
  p_email TEXT,
  p_role TEXT DEFAULT 'member',
  p_message TEXT DEFAULT NULL,
  p_base_url TEXT DEFAULT 'https://www.clientcomm.app/invite'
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
  
  -- Generate invitation link with new URL
  v_invite_link := 'https://www.clientcomm.app/invite/' || v_invitation_id || '/' || v_invitation_token;
  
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

-- Update URLs in triggers if they exist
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
  
  -- Generate invitation link with the updated URL
  v_invite_link := 'https://www.clientcomm.app/invite/' || NEW.id || '/' || NEW.token;
  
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

-- Update the accept_company_invitation function with consistent parameter names
DROP FUNCTION IF EXISTS public.accept_company_invitation(UUID, TEXT, UUID);
DROP FUNCTION IF EXISTS public.accept_company_invitation(UUID, TEXT);
DROP FUNCTION IF EXISTS public.accept_company_invitation(TEXT);

-- Create a new version of the function that works with the updated client code
CREATE OR REPLACE FUNCTION public.accept_company_invitation(
  p_invitation_id UUID,
  p_token TEXT
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_invitation_record RECORD;
  v_company_id UUID;
  v_user_email TEXT;
  v_email TEXT;
  v_role TEXT;
  v_result JSONB;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be logged in to accept an invitation';
  END IF;
  
  -- Get user email
  SELECT email INTO v_user_email
  FROM auth.users
  WHERE id = v_user_id;
  
  -- Find the invitation
  SELECT 
    id, 
    company_id, 
    email, 
    role,
    status,
    expires_at
  INTO v_invitation_record
  FROM company_invitations
  WHERE id = p_invitation_id
  AND token = p_token;
  
  -- Check if invitation exists
  IF v_invitation_record IS NULL THEN
    RETURN jsonb_build_object(
      'success', FALSE,
      'message', 'Invalid or expired invitation'
    );
  END IF;
  
  -- Check if invitation has expired
  IF v_invitation_record.expires_at < NOW() THEN
    UPDATE company_invitations
    SET status = 'expired'
    WHERE id = v_invitation_record.id;
    
    RETURN jsonb_build_object(
      'success', FALSE,
      'message', 'Invitation has expired'
    );
  END IF;
  
  -- Check if already accepted
  IF v_invitation_record.status = 'accepted' THEN
    RETURN jsonb_build_object(
      'success', TRUE,
      'message', 'Invitation was already accepted',
      'company_id', v_invitation_record.company_id
    );
  END IF;
  
  -- Check if email matches (if invitation has an email)
  IF v_invitation_record.email IS NOT NULL AND v_invitation_record.email != '' THEN
    IF v_invitation_record.email != v_user_email THEN
      RETURN jsonb_build_object(
        'success', FALSE,
        'message', format('This invitation was sent to %s but you are logged in as %s', 
                        v_invitation_record.email, v_user_email)
      );
    END IF;
  END IF;
  
  -- Check if user is already a member
  IF EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = v_invitation_record.company_id
    AND user_id = v_user_id
  ) THEN
    -- Update invitation status
    UPDATE company_invitations
    SET 
      status = 'accepted',
      accepted_at = NOW(),
      accepted_by = v_user_id
    WHERE id = v_invitation_record.id;
    
    RETURN jsonb_build_object(
      'success', TRUE,
      'message', 'You are already a member of this company',
      'company_id', v_invitation_record.company_id
    );
  END IF;
  
  -- Add user to company_members
  INSERT INTO company_members (
    company_id,
    user_id,
    role
  ) VALUES (
    v_invitation_record.company_id,
    v_user_id,
    v_invitation_record.role
  );
  
  -- Update invitation status
  UPDATE company_invitations
  SET 
    status = 'accepted',
    accepted_at = NOW(),
    accepted_by = v_user_id
  WHERE id = v_invitation_record.id;
  
  -- Return success
  RETURN jsonb_build_object(
    'success', TRUE,
    'message', 'Successfully joined company',
    'company_id', v_invitation_record.company_id,
    'role', v_invitation_record.role
  );
END;
$$;

-- Create a helper function to check if an invitation is valid
CREATE OR REPLACE FUNCTION public.check_invitation_valid(
  invitation_id UUID,
  token TEXT
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_record RECORD;
  v_company_name TEXT;
  v_inviter_email TEXT;
BEGIN
  -- Get the invitation details
  SELECT * INTO v_record
  FROM company_invitations
  WHERE id = invitation_id
  AND token = token
  AND status = 'pending'
  AND expires_at > NOW();
  
  -- Check if invitation exists and is valid
  IF v_record IS NULL THEN
    RETURN jsonb_build_object(
      'is_valid', FALSE
    );
  END IF;
  
  -- Get company name
  SELECT name INTO v_company_name
  FROM companies
  WHERE id = v_record.company_id;
  
  -- Get inviter email if available
  SELECT email INTO v_inviter_email
  FROM auth.users
  WHERE id = v_record.created_by;
  
  -- Return invitation details
  RETURN jsonb_build_object(
    'is_valid', TRUE,
    'company_id', v_record.company_id,
    'company_name', v_company_name,
    'email', v_record.email,
    'role', v_record.role,
    'inviter_email', v_inviter_email,
    'expires_at', v_record.expires_at
  );
END;
$$; 