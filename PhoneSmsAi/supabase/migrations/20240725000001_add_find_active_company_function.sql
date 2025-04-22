-- Create a security definer function to find an active company
-- This bypasses RLS policies to ensure the webhook handler can always find an active company

-- Drop the function if it already exists
DROP FUNCTION IF EXISTS public.find_active_company();

-- Create the function
CREATE OR REPLACE FUNCTION public.find_active_company()
RETURNS TABLE (
  id uuid,
  name text,
  phone text,
  email text,
  address text,
  city text,
  state text,
  zipcode text,
  country text,
  status text,
  twilio_phone_number text,
  twilio_account_sid text,
  twilio_auth_token text,
  business_hours jsonb,
  about text,
  service_areas text[],
  services jsonb,
  knowledge jsonb,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT c.*
  FROM companies c
  WHERE c.status = 'active'
  LIMIT 1;
END;
$$;

-- Set permissions on the function
ALTER FUNCTION public.find_active_company() OWNER TO postgres;
GRANT EXECUTE ON FUNCTION public.find_active_company() TO authenticated;
GRANT EXECUTE ON FUNCTION public.find_active_company() TO service_role;

-- Add comment explaining the function
COMMENT ON FUNCTION public.find_active_company() IS 'Securely get an active company, bypassing RLS - used by webhooks'; 