-- Drop the broken policy
DROP POLICY IF EXISTS "Companies access policy" ON companies;

-- Create proper company policies
CREATE POLICY "Companies view policy"
    ON companies FOR SELECT
    USING (
        auth.uid() = user_id -- Can view companies they own
        OR 
        EXISTS ( -- Can view companies they are members of
            SELECT 1 FROM company_members
            WHERE company_id = companies.id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Companies insert policy"
    ON companies FOR INSERT
    WITH CHECK (auth.uid() = user_id); -- Users can create their own companies

CREATE POLICY "Companies update policy"
    ON companies FOR UPDATE
    USING (auth.uid() = user_id); -- Only owners can update

CREATE POLICY "Companies delete policy"
    ON companies FOR DELETE
    USING (auth.uid() = user_id); -- Only owners can delete

-- Also ensure company_members allows creation
DROP POLICY IF EXISTS "Members access policy" ON company_members;

CREATE POLICY "Members view policy"
    ON company_members FOR SELECT
    USING (
        user_id = auth.uid() -- Can view own memberships
        OR
        EXISTS ( -- Can view if company owner
            SELECT 1 FROM companies
            WHERE id = company_members.company_id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Members insert policy"
    ON company_members FOR INSERT
    WITH CHECK (
        EXISTS ( -- Only company owners can add members
            SELECT 1 FROM companies
            WHERE id = company_id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Members update policy"
    ON company_members FOR UPDATE
    USING (
        EXISTS ( -- Only company owners can update members
            SELECT 1 FROM companies
            WHERE id = company_id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Members delete policy"
    ON company_members FOR DELETE
    USING (
        EXISTS ( -- Only company owners can remove members
            SELECT 1 FROM companies
            WHERE id = company_id
            AND user_id = auth.uid()
        )
        OR user_id = auth.uid() -- Or members can remove themselves
    ); 