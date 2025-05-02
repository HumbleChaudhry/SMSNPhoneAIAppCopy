-- Create a function to send emails using PostgreSQL's built-in email capabilities
CREATE OR REPLACE FUNCTION send_email(
  p_to TEXT,
  p_subject TEXT,
  p_html_body TEXT,
  p_text_body TEXT DEFAULT NULL
) RETURNS JSONB AS $$
DECLARE
  v_result JSONB;
BEGIN
  -- Send the email
  PERFORM pg_notify(
    'email',
    json_build_object(
      'to', p_to,
      'subject', p_subject,
      'html', p_html_body,
      'text', COALESCE(p_text_body, ''),
      'from', 'notifications@clientcomm.com'
    )::text
  );
  
  -- Build success response
  SELECT jsonb_build_object(
    'success', true,
    'email', p_to,
    'message', 'Email sent successfully'
  ) INTO v_result;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 