-- Add index for faster company member lookups
CREATE INDEX IF NOT EXISTS idx_company_members_user_id_company_id 
ON company_members(user_id, company_id);

-- Drop and recreate the view policy to be simpler
DROP POLICY IF EXISTS "Companies view policy" ON companies;
CREATE POLICY "Companies view policy"
    ON companies FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = companies.id
            AND user_id = auth.uid()
        )
    );

-- Ensure company_members has proper RLS
ALTER TABLE company_members ENABLE ROW LEVEL SECURITY;

-- Make sure we can query company_members
DROP POLICY IF EXISTS "Members view policy" ON company_members;
CREATE POLICY "Members view policy"
    ON company_members FOR SELECT
    USING (user_id = auth.uid()); 