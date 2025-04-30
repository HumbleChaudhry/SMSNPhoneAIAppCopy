-- This migration adds a custom email template for company invitations to Supabase Auth

-- First ensure we have the email templates table
CREATE TABLE IF NOT EXISTS auth.email_templates (
  template_name TEXT PRIMARY KEY,
  subject TEXT NOT NULL,
  html_content TEXT NOT NULL,
  text_content TEXT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert or update the invite-user template
INSERT INTO auth.email_templates (template_name, subject, html_content, text_content)
VALUES (
  'invite-user',
  'You have been invited to {{company_name}} on ClientComm',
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
      <a href="{{site_url}}/{{invite_link}}" class="button">Accept Invitation</a>
    </p>
    
    <p>Or copy and paste this URL into your browser:</p>
    <p style="word-break: break-all;">{{site_url}}/{{invite_link}}</p>
    
    <p>This invitation will expire in 7 days.</p>
  </div>
  <div class="footer">
    <p>This is an automated message from ClientComm. Please do not reply to this email.</p>
    <p>&copy; 2024 ClientComm. All rights reserved.</p>
  </div>
</body>
</html>',
  'You have been invited to create a user on ClientComm for the company {{company_name}}.

The invitation was sent by: {{inviter_email}}

Follow this link to accept the invitation:
{{site_url}}/{{invite_link}}

This invitation will expire in 7 days.

This is an automated message from ClientComm. Please do not reply to this email.'
)
ON CONFLICT (template_name) 
DO UPDATE SET
  subject = EXCLUDED.subject,
  html_content = EXCLUDED.html_content,
  text_content = EXCLUDED.text_content,
  updated_at = NOW(); 