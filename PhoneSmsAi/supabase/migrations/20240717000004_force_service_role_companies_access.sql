-- This migration addresses a critical issue where the service role cannot access
-- the companies table despite policies being in place. This is causing webhook failures.

-- First, drop any potentially conflicting policies
DROP POLICY IF EXISTS "Service role bypass for companies table" ON companies;
DROP POLICY IF EXISTS "Service role can access all companies" ON companies;

-- Create a new policy with a different approach:
-- 1. Make it very explicit that it's for the service role
-- 2. Use extremely permissive conditions
-- 3. Add explanatory comments
CREATE POLICY "webhook_service_role_full_access_policy"
ON companies
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Add a comment to explain this policy's purpose
COMMENT ON POLICY "webhook_service_role_full_access_policy" ON companies
IS 'Ensures webhook and API services have full access to companies table regardless of RLS';

-- As a troubleshooting step, let's also verify that the webhooks can access company data
-- by creating a helper function that explicitly uses security definer to bypass RLS
CREATE OR REPLACE FUNCTION find_company_by_id(company_id_param UUID)
RETURNS SETOF companies
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT * FROM companies WHERE id = company_id_param;
$$;

-- Grant execute permission to this function
GRANT EXECUTE ON FUNCTION find_company_by_id TO service_role;

-- Add a comment to explain this function's purpose
COMMENT ON FUNCTION find_company_by_id
IS 'Helper function to find companies by ID, bypassing RLS for service role use in webhooks'; 