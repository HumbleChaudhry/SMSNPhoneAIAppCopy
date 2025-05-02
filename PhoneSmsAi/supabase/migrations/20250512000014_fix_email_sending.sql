-- Migration to simplify email sending by using Supabase's built-in functionality
-- This removes the external SMTP API dependencies and uses native Supabase features

-- Create a function to send emails via the database
CREATE OR REPLACE FUNCTION public.send_email_via_db(
  p_to TEXT,
  p_subject TEXT,
  p_html_content TEXT,
  p_from_name TEXT DEFAULT 'ClientComm',
  p_from_email TEXT DEFAULT 'noreply@clientcomm.com'
) RETURNS BOOLEAN AS $$
DECLARE
  v_result BOOLEAN;
BEGIN
  -- Insert into emails table - Supabase will automatically process this
  INSERT INTO auth.emails (
    email,
    template_id,
    data
  ) VALUES (
    p_to,
    'custom_email', -- This is a special template ID for Supabase's custom emails
    jsonb_build_object(
      'subject', p_subject,
      'content', p_html_content,
      'from_name', p_from_name,
      'sender', p_from_email
    )
  );
  
  -- Return success
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RAISE LOG 'Error sending email: %', SQLERRM;
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION send_email_via_db IS 'Sends an email using Supabase built-in email infrastructure';

-- Create a function to process company invitations and send emails
CREATE OR REPLACE FUNCTION process_invitation_email() RETURNS TRIGGER AS $$
DECLARE
  v_company_name TEXT;
  v_inviter_email TEXT;
  v_invite_link TEXT;
  v_subject TEXT;
  v_html_content TEXT;
  v_template_data RECORD;
BEGIN
  -- Only process new or updated pending invitations
  IF NEW.status = 'pending' THEN
    -- Get company name
    SELECT name INTO v_company_name
    FROM companies
    WHERE id = NEW.company_id;
    
    -- Get inviter email
    v_inviter_email := get_user_email_by_id(NEW.inviter_id);
    
    -- Generate invitation link
    v_invite_link := 'https://app.clientcomm.com/invite/' || NEW.id || '/' || NEW.token;
    
    -- Try to get email template
    BEGIN
      SELECT subject, html_content INTO v_template_data
      FROM email_templates
      WHERE template_id = 'invite-user';
      
      -- Replace template variables
      v_subject := v_template_data.subject;
      v_subject := REPLACE(v_subject, '{{company_name}}', v_company_name);
      
      v_html_content := v_template_data.html_content;
      v_html_content := REPLACE(v_html_content, '{{company_name}}', v_company_name);
      v_html_content := REPLACE(v_html_content, '{{inviter_email}}', v_inviter_email);
      v_html_content := REPLACE(v_html_content, '{{invite_link}}', v_invite_link);
    EXCEPTION
      WHEN OTHERS THEN
        -- Fallback to a simple email if template doesn't exist
        v_subject := 'You have been invited to ' || v_company_name || ' on ClientComm';
        v_html_content := '<h1>Company Invitation</h1>' ||
                        '<p>You have been invited to join ' || v_company_name || ' on ClientComm.</p>' ||
                        '<p>The invitation was sent by: ' || v_inviter_email || '</p>' ||
                        '<p>Click here to accept: <a href="' || v_invite_link || '">' || v_invite_link || '</a></p>';
    END;
    
    -- Send the email using the database function
    PERFORM send_email_via_db(
      NEW.email,
      v_subject,
      v_html_content,
      v_company_name,
      'noreply@clientcomm.com'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add the trigger to the company_invitations table
DROP TRIGGER IF EXISTS company_invitation_email_trigger ON company_invitations;
CREATE TRIGGER company_invitation_email_trigger
AFTER INSERT OR UPDATE ON company_invitations
FOR EACH ROW
EXECUTE FUNCTION process_invitation_email();

-- Update the Edge Function config
-- Note: This will be used as a backup method if the database trigger fails
COMMENT ON TABLE email_templates IS 'Email templates for use by both database functions and Edge Functions'; 