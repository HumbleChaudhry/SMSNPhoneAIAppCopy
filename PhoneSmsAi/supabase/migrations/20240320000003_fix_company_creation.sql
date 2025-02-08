-- Drop existing company policy
DROP POLICY IF EXISTS "Companies base policy" ON companies;

-- Create separate policies for different operations
CREATE POLICY "Companies select policy"
    ON companies FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Companies insert policy"
    ON companies FOR INSERT
    WITH CHECK (auth.uid() = user_id);  -- Any authenticated user can create a company

CREATE POLICY "Companies update policy"
    ON companies FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Companies delete policy"
    ON companies FOR DELETE
    USING (auth.uid() = user_id);

-- Add policy for company_members to allow self-insertion for company creators
CREATE POLICY "Auto member insert for company creator"
    ON company_members FOR INSERT
    WITH CHECK (
        auth.uid() = user_id AND
        EXISTS (
            SELECT 1 FROM companies
            WHERE id = company_id
            AND user_id = auth.uid()
        )
    ); 