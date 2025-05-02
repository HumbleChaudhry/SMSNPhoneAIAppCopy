-- Fix created_by issue and remove email testing

-- Fix the send_company_invitation function to use inviter_id instead of created_by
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
  
  -- Create random token using md5 (more compatible)
  v_token := md5(random()::text || clock_timestamp()::text);
  
  INSERT INTO company_invitations (
    company_id,
    email,
    role,
    message,
    status,
    token,
    inviter_id    -- Using inviter_id instead of created_by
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