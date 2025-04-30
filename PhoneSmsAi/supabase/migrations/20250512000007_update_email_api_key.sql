-- Migration to store Resend API key securely in a private table
-- and update the send_email_direct function to use it

-- Create a private schema for storing sensitive information if it doesn't exist
CREATE SCHEMA IF NOT EXISTS private;

-- Create a table to store API keys
CREATE TABLE IF NOT EXISTS private.api_keys (
  service TEXT PRIMARY KEY,
  api_key TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Restrict access to the table
ALTER TABLE private.api_keys ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Only service role can manage api_keys" ON private.api_keys;
CREATE POLICY "Only service role can manage api_keys" ON private.api_keys
  USING (auth.jwt() IS NOT NULL AND auth.jwt()->>'role' = 'service_role');

-- Insert the Resend API key (replace with your actual key)
-- Warning: This key will be visible in migration files, so you should replace it manually in production
INSERT INTO private.api_keys (service, api_key)
VALUES ('resend', 're_YOUR_ACTUAL_RESEND_API_KEY_HERE')
ON CONFLICT (service) DO UPDATE SET api_key = EXCLUDED.api_key, updated_at = NOW();

-- Now update the send_email_direct function to use the stored API key
CREATE OR REPLACE FUNCTION public.send_email_direct(
  from_email TEXT,
  to_email TEXT,
  subject TEXT,
  html_body TEXT,
  company_name TEXT DEFAULT 'ClientComm'
) RETURNS JSONB AS $$
DECLARE
  response JSONB;
  api_key TEXT;
BEGIN
  -- Get the API key from the private table
  SELECT a.api_key INTO api_key
  FROM private.api_keys a
  WHERE a.service = 'resend';
  
  IF api_key IS NULL THEN
    RAISE EXCEPTION 'Resend API key not found in private.api_keys table';
  END IF;
  
  -- Call Resend API to send the email
  SELECT
    (data)::jsonb AS response
  FROM
    http((
      'POST',
      'https://api.resend.com/emails',
      ARRAY[
        http_header('Content-Type', 'application/json'),
        http_header('Authorization', 'Bearer ' || api_key)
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
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'error', SQLERRM,
      'status', 'error'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 