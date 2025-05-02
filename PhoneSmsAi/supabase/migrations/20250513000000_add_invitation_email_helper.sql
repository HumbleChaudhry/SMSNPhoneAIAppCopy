-- Add helper function for invitation emails
-- This migration adds a helper function for the invitation email system

-- Setup a function that prepares invitation data for the Edge Function
CREATE OR REPLACE FUNCTION send_invitation_email(
  p_email TEXT,
  p_company_id UUID,
  p_company_name TEXT,
  p_inviter_email TEXT,
  p_invitation_id UUID,
  p_token UUID,
  p_role TEXT DEFAULT 'member',
  p_message TEXT DEFAULT NULL
)
RETURNS JSONB
SECURITY DEFINER
LANGUAGE plpgsql
AS $$
DECLARE
  v_invitation_link TEXT;
  v_response JSONB;
BEGIN
  -- Generate invitation link
  v_invitation_link := 'https://app.clientcomm.com/invite/' || p_invitation_id::TEXT || '/' || p_token::TEXT;
  
  -- Return a response structure with all data needed for the Edge Function
  v_response := jsonb_build_object(
    'success', true,
    'email', p_email,
    'invitation_id', p_invitation_id,
    'token', p_token,
    'company_id', p_company_id,
    'company_name', p_company_name,
    'inviter_email', p_inviter_email,
    'role', p_role,
    'message', p_message,
    'invitation_link', v_invitation_link
  );
  
  RETURN v_response;
END;
$$; 