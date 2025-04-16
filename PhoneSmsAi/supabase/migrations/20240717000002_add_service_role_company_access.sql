-- Fix webhook access to companies table by allowing service role to bypass RLS
-- This is needed for the incoming message webhook to work properly

-- Enable service role to access companies table regardless of RLS policies
CREATE POLICY "Service role can access all companies"
ON companies
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- This ensures the webhook can always find companies when looking up by ID
COMMENT ON POLICY "Service role can access all companies" ON companies
IS 'Allows the service role (used by webhooks and API routes) to bypass RLS on companies table';