-- Add security definer functions to bypass RLS for company retrieval
-- These allow the webhook handler to find companies even with RLS active

-- Function to find a company by ID, bypassing RLS
CREATE OR REPLACE FUNCTION find_company_by_id(company_id_param UUID)
RETURNS SETOF companies
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM companies WHERE id = company_id_param;
$$;

-- Function to find companies with status 'active', bypassing RLS
CREATE OR REPLACE FUNCTION find_active_companies()
RETURNS SETOF companies
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM companies WHERE status = 'active' ORDER BY created_at DESC;
$$;

-- Function to find a company by phone number, bypassing RLS
CREATE OR REPLACE FUNCTION find_company_by_phone(phone_number_param TEXT)
RETURNS SETOF companies
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM companies WHERE twilio_phone_number = phone_number_param;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION find_company_by_id TO authenticated;
GRANT EXECUTE ON FUNCTION find_active_companies TO authenticated;
GRANT EXECUTE ON FUNCTION find_company_by_phone TO authenticated;

-- Also grant execute permissions to anon users for API routes
GRANT EXECUTE ON FUNCTION find_company_by_id TO anon;
GRANT EXECUTE ON FUNCTION find_active_companies TO anon;
GRANT EXECUTE ON FUNCTION find_company_by_phone TO anon; 