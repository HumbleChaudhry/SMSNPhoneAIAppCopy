-- Drop trigger and function from debug migration
DROP TRIGGER IF EXISTS companies_auth_log ON companies;
DROP FUNCTION IF EXISTS log_auth_info();

-- Ensure metrics is properly set up in companies table
ALTER TABLE companies 
    ALTER COLUMN metrics SET DEFAULT '{"clientCount": 0, "messageCount": 0, "generatorCount": 0}'::jsonb;

-- Add policies for company creation
CREATE POLICY "Allow users to create companies"
    ON companies FOR INSERT
    WITH CHECK (true);  -- Anyone can create a company initially

-- Add policies for company members creation
CREATE POLICY "Allow company creators to become members"
    ON company_members FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
    );

-- Drop any existing recursive policies
DROP POLICY IF EXISTS "Company owners can manage memberships" ON company_members;

-- Simpler member management policy
CREATE POLICY "Basic member management"
    ON company_members FOR ALL
    USING (auth.uid() = user_id); 