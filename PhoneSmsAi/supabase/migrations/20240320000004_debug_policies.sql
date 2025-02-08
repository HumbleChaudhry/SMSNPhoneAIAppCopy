-- Drop and recreate policies with simpler rules for debugging
DROP POLICY IF EXISTS "Companies select policy" ON companies;
DROP POLICY IF EXISTS "Companies insert policy" ON companies;
DROP POLICY IF EXISTS "Companies update policy" ON companies;
DROP POLICY IF EXISTS "Companies delete policy" ON companies;

-- Simpler company policies for testing
CREATE POLICY "Debug companies select"
    ON companies FOR SELECT
    USING (true);  -- Temporarily allow all selects for debugging

CREATE POLICY "Debug companies insert"
    ON companies FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Add logging function for DML operations only (no SELECT)
CREATE OR REPLACE FUNCTION log_auth_info()
RETURNS trigger AS $$
BEGIN
    RAISE NOTICE 'Auth UID: %, Operation: %', auth.uid(), TG_OP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add trigger for logging (without SELECT)
CREATE TRIGGER companies_auth_log
    BEFORE INSERT OR UPDATE OR DELETE ON companies
    FOR EACH STATEMENT
    EXECUTE FUNCTION log_auth_info(); 