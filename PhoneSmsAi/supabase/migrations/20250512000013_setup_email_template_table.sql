-- This migration sets up metadata for invitation emails

-- Store the email template in a metadata table for the Edge Function to access
CREATE TABLE IF NOT EXISTS public.email_templates (
  template_id TEXT PRIMARY KEY,
  template_name TEXT NOT NULL,
  subject TEXT NOT NULL,
  html_content TEXT NOT NULL,
  is_enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Grant access to the email_templates table
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role can manage email templates" ON public.email_templates
  USING (auth.jwt() IS NOT NULL AND auth.jwt()->>'role' = 'service_role')
  WITH CHECK (auth.jwt() IS NOT NULL AND auth.jwt()->>'role' = 'service_role');

-- Insert the invitation email template
INSERT INTO public.email_templates (
  template_id,
  template_name,
  subject,
  html_content
) VALUES (
  'invite-user',
  'Company Invitation',
  'You have been invited to join {{company_name}} on ClientComm',
  '<!DOCTYPE html>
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
    <p>You have been invited to create a user on <strong>ClientComm</strong> for the company <strong>{{company_name}}</strong>.</p>
    
    <p>The invitation was sent by: {{inviter_email}}</p>
    
    <p>Follow this link to accept the invitation:</p>
    
    <p style="text-align: center;">
      <a href="{{invite_link}}" class="button">Accept Invitation</a>
    </p>
    
    <p>Or copy and paste this URL into your browser:</p>
    <p style="word-break: break-all;">{{invite_link}}</p>
    
    <p>This invitation will expire in 7 days.</p>
  </div>
  <div class="footer">
    <p>This is an automated message from ClientComm. Please do not reply to this email.</p>
    <p>&copy; 2024 ClientComm. All rights reserved.</p>
  </div>
</body>
</html>'
) ON CONFLICT (template_id) DO UPDATE
SET
  template_name = EXCLUDED.template_name,
  subject = EXCLUDED.subject,
  html_content = EXCLUDED.html_content,
  updated_at = NOW();

-- Update the send_company_invitation function comment
COMMENT ON FUNCTION send_company_invitation IS 'Creates a company invitation to be used with email notifications'; 