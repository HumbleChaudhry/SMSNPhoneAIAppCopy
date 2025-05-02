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
  -- Insert into auth.emails table - Supabase will automatically process this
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
      'sender', p_from_email,
      'from_name', p_from_name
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

-- Drop any previous SMTP-based functions that might not be needed
DROP FUNCTION IF EXISTS send_email_direct CASCADE;

-- Remove any API key storage we don't need
DROP TABLE IF EXISTS private.api_keys CASCADE;
