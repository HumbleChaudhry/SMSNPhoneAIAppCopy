-- This migration adds a direct email sending method from PostgreSQL
-- using the http extension to call a transactional email API

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS http;

-- Function to directly send emails using Resend API
CREATE OR REPLACE FUNCTION public.send_email_direct(
  from_email TEXT,
  to_email TEXT,
  subject TEXT,
  html_body TEXT,
  company_name TEXT DEFAULT 'ClientComm'
) RETURNS JSONB AS $$
DECLARE
  response JSONB;
BEGIN
  -- Call Resend API to send the email
  SELECT
    (data)::jsonb AS response
  FROM
    http((
      'POST',
      'https://api.resend.com/emails',
      ARRAY[
        http_header('Content-Type', 'application/json'),
        http_header('Authorization', 'Bearer re_123YOUR_RESEND_API_KEY') -- Replace with your actual API key
      ],
      'application/json',
      jsonb_build_object(
        'from', from_email,
        'to', to_email,
        'subject', subject,
        'html', html_body
      )::text
    )) INTO response;
  
  RETURN response;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Now update the send_company_invitation function to use the direct email method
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
  v_inviter_email TEXT;
  v_invite_link TEXT;
  v_email_result JSONB;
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
      expires_at = NOW() + INTERVAL '7 days'
    WHERE company_id = p_company_id AND email = p_email AND status = 'pending'
    RETURNING id INTO v_invitation_id;
  ELSE
    -- Create new invitation - Using name column to store additional info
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
      p_message,
      'pending'
    )
    RETURNING id INTO v_invitation_id;
  END IF;
  
  -- Generate invitation link and build HTML email
  v_invite_link := 'https://app.clientcomm.com/invite/' || v_invitation_id || '/' || v_invitation_token;
  
  -- Create HTML email content
  DECLARE
    v_html_body TEXT;
  BEGIN
    v_html_body := '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Company Invitation</title>
  <style>
    body { 
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background-color: #8F0B0B;
      color: white;
      padding: 20px;
      text-align: center;
      border-radius: 5px 5px 0 0;
    }
    .content {
      padding: 20px;
      border: 1px solid #ddd;
      border-top: none;
      border-radius: 0 0 5px 5px;
    }
    .button {
      display: inline-block;
      background-color: #8F0B0B;
      color: white;
      text-decoration: none;
      padding: 10px 20px;
      border-radius: 5px;
      margin: 20px 0;
    }
    .footer {
      margin-top: 20px;
      font-size: 12px;
      color: #777;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>Company Invitation</h1>
  </div>
  <div class="content">
    <p>You have been invited to create a user on <strong>ClientComm</strong> for the company <strong>' || v_company_name || '</strong>.</p>
    
    <p>The invitation was sent by: ' || v_inviter_email || '</p>
    
    <p>Follow this link to accept the invitation:</p>
    
    <p style="text-align: center;">
      <a href="' || v_invite_link || '" class="button">Accept Invitation</a>
    </p>
    
    <p>Or copy and paste this URL into your browser:</p>
    <p style="word-break: break-all;">' || v_invite_link || '</p>
    
    <p>This invitation will expire in 7 days.</p>
  </div>
  <div class="footer">
    <p>This is an automated message from ClientComm. Please do not reply to this email.</p>
    <p>&copy; 2024 ClientComm. All rights reserved.</p>
  </div>
</body>
</html>';

    -- Send the email directly using the send_email_direct function
    v_email_result := send_email_direct(
      'invitations@clientcomm.com',  -- Update this to your verified sender
      p_email,
      'You have been invited to ' || v_company_name || ' on ClientComm',
      v_html_body,
      v_company_name
    );
  END;
  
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
    'email_sent', TRUE,
    'email_result', v_email_result
  );
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comments for the function
COMMENT ON FUNCTION send_company_invitation IS 'Creates a company invitation and sends an email to the recipient using direct HTTP email API'; 