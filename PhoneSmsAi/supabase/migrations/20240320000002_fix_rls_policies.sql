-- Drop all existing policies to start fresh
DROP POLICY IF EXISTS "Users can view companies they are members of" ON companies;
DROP POLICY IF EXISTS "Users can create companies" ON companies;
DROP POLICY IF EXISTS "Company owners can update their companies" ON companies;
DROP POLICY IF EXISTS "Users can view their memberships" ON company_members;
DROP POLICY IF EXISTS "Company owners can manage memberships" ON company_members;

-- Companies policies
CREATE POLICY "Companies base policy"
    ON companies FOR ALL
    USING (
        CASE
            WHEN auth.uid() = user_id THEN true  -- Owner can do anything
            WHEN EXISTS (
                SELECT 1 FROM company_members
                WHERE company_id = id
                AND user_id = auth.uid()
            ) THEN true  -- Members can access
            ELSE false
        END
    );

-- Company members policies
CREATE POLICY "Members base policy"
    ON company_members FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Members insert policy"
    ON company_members FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM companies
            WHERE id = company_id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Members update policy"
    ON company_members FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM companies
            WHERE id = company_id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Members delete policy"
    ON company_members FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM companies
            WHERE id = company_id
            AND user_id = auth.uid()
        )
    ); 