-- Combined RLS fix that replaces both previous migrations
-- This fixes the infinite recursion error AND uses correct JWT syntax

-- First, make sure company_members table exists with correct structure
CREATE TABLE IF NOT EXISTS company_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    UNIQUE (company_id, user_id)
);

-- Clean slate - drop all policies that might conflict
DROP POLICY IF EXISTS "strict_members_select_isolation" ON company_members;
DROP POLICY IF EXISTS "strict_members_insert_isolation" ON company_members;
DROP POLICY IF EXISTS "strict_members_update_isolation" ON company_members;
DROP POLICY IF EXISTS "strict_members_delete_isolation" ON company_members;
DROP POLICY IF EXISTS "simple_members_select" ON company_members;
DROP POLICY IF EXISTS "simple_members_insert" ON company_members;
DROP POLICY IF EXISTS "simple_members_update" ON company_members;
DROP POLICY IF EXISTS "simple_members_delete" ON company_members;
DROP POLICY IF EXISTS "Users can view their memberships" ON company_members;
DROP POLICY IF EXISTS "Company owners can manage memberships" ON company_members;
DROP POLICY IF EXISTS "Members view policy" ON company_members;
DROP POLICY IF EXISTS "Members insert policy" ON company_members;
DROP POLICY IF EXISTS "Members update policy" ON company_members;
DROP POLICY IF EXISTS "Members delete policy" ON company_members;
DROP POLICY IF EXISTS "Members access policy" ON company_members;
DROP POLICY IF EXISTS "Basic member management" ON company_members;
DROP POLICY IF EXISTS "Auto member insert for company creator" ON company_members;
DROP POLICY IF EXISTS "Allow company creators to become members" ON company_members;
DROP POLICY IF EXISTS "company_creator_add_self" ON company_members;
DROP POLICY IF EXISTS "service_role_all_companies" ON companies;
DROP POLICY IF EXISTS "service_role_all_company_members" ON company_members;
DROP POLICY IF EXISTS "strict_company_select_isolation" ON companies;
DROP POLICY IF EXISTS "Companies view policy" ON companies;

-- Create simplified non-recursive policies
-- SELECT: Users can see their own memberships
CREATE POLICY "member_view_own"
    ON company_members FOR SELECT
    USING (user_id = auth.uid());

-- INSERT: Users can add themselves as members
CREATE POLICY "member_insert_self"
    ON company_members FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- UPDATE: Users can update their own records
CREATE POLICY "member_update_own"
    ON company_members FOR UPDATE
    USING (user_id = auth.uid());

-- DELETE: Users can remove themselves
CREATE POLICY "member_delete_own"
    ON company_members FOR DELETE
    USING (user_id = auth.uid());

-- Companies: Users can see companies they own
CREATE POLICY "company_select_owned"
    ON companies FOR SELECT
    USING (user_id = auth.uid());

-- Companies: Users can see companies they're members of
CREATE POLICY "company_select_member"
    ON companies FOR SELECT
    USING (
        id IN (
            SELECT company_id FROM company_members
            WHERE user_id = auth.uid()
        )
    );

-- INSERT: Anyone can create companies
CREATE POLICY "company_insert_any"
    ON companies FOR INSERT
    WITH CHECK (true);

-- Helper function for company creation to auto-add owner
CREATE OR REPLACE FUNCTION ensure_company_user_and_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER -- Bypasses RLS
AS $$
BEGIN
    -- Set the user_id to the current user
    NEW.user_id := auth.uid();
    RETURN NEW;
END;
$$;

-- Create the trigger for setting user_id
DROP TRIGGER IF EXISTS before_company_insert ON companies;
CREATE TRIGGER before_company_insert
    BEFORE INSERT ON companies
    FOR EACH ROW
    EXECUTE FUNCTION ensure_company_user_and_owner();

-- Function to add owner after company creation
CREATE OR REPLACE FUNCTION auto_add_company_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER -- Bypasses RLS
AS $$
BEGIN
    -- Insert directly, bypassing RLS
    INSERT INTO company_members (
        company_id,
        user_id,
        role
    ) VALUES (
        NEW.id,
        NEW.user_id,
        'owner'
    )
    ON CONFLICT (company_id, user_id) DO UPDATE
    SET role = 'owner';
    
    RETURN NEW;
END;
$$;

-- Create the trigger
DROP TRIGGER IF EXISTS after_insert_company ON companies;
CREATE TRIGGER after_insert_company
    AFTER INSERT ON companies
    FOR EACH ROW
    EXECUTE FUNCTION auto_add_company_owner();

-- Function to add missing owners for existing companies
CREATE OR REPLACE FUNCTION repair_company_owners()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER -- Bypass RLS
AS $$
DECLARE
    company_rec RECORD;
BEGIN
    -- For each company
    FOR company_rec IN SELECT id, user_id FROM companies WHERE user_id IS NOT NULL
    LOOP
        -- Ensure owner exists in company_members
        INSERT INTO company_members (
            company_id,
            user_id,
            role
        ) VALUES (
            company_rec.id,
            company_rec.user_id,
            'owner'
        )
        ON CONFLICT (company_id, user_id) DO UPDATE
        SET role = 'owner';
    END LOOP;
END;
$$;

-- Run the repair function
SELECT repair_company_owners(); 