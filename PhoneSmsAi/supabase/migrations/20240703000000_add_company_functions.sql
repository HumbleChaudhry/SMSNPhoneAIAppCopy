-- Create a function to find a company by phone number that bypasses RLS
CREATE OR REPLACE FUNCTION find_company_by_phone(phone_number_param TEXT)
RETURNS SETOF companies
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM companies 
  WHERE twilio_phone_number = phone_number_param
  AND status = 'active'
  ORDER BY created_at DESC;
$$;

-- Create or replace find_active_companies if it doesn't exist
CREATE OR REPLACE FUNCTION find_active_companies()
RETURNS SETOF companies
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM companies 
  WHERE status = 'active'
  ORDER BY created_at DESC;
$$; 