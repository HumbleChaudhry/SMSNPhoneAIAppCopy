-- Fix company_members table access and ensure proper user data isolation
-- This migration ensures each user only sees their own companies and related data

-- First, create company_members table if it doesn't exist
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

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_company_members_company_user ON company_members(company_id, user_id);

-- Disable all existing RLS policies for companies to avoid conflicts
DROP POLICY IF EXISTS "Users can view their own company" ON companies;
DROP POLICY IF EXISTS "Users can create their own company" ON companies;
DROP POLICY IF EXISTS "Users can update their own company" ON companies;
DROP POLICY IF EXISTS "Users can delete their own company" ON companies;
DROP POLICY IF EXISTS "Companies view policy" ON companies;
DROP POLICY IF EXISTS "Companies select policy" ON companies;
DROP POLICY IF EXISTS "Companies insert policy" ON companies;
DROP POLICY IF EXISTS "Companies update policy" ON companies;
DROP POLICY IF EXISTS "Companies delete policy" ON companies;
DROP POLICY IF EXISTS "Users can view companies they are members of" ON companies;
DROP POLICY IF EXISTS "Users can create companies" ON companies;
DROP POLICY IF EXISTS "Company owners can update their companies" ON companies;
DROP POLICY IF EXISTS "Companies access policy" ON companies;
DROP POLICY IF EXISTS "Debug companies select" ON companies;
DROP POLICY IF EXISTS "Debug companies insert" ON companies;
DROP POLICY IF EXISTS "Allow users to create companies" ON companies;

-- Disable all existing RLS policies for company_members to avoid conflicts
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

-- Ensure RLS is enabled
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_members ENABLE ROW LEVEL SECURITY;

-- Strict SELECT policy for companies - only see companies where you are a member
CREATE POLICY "strict_company_select_isolation"
    ON companies FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = companies.id
            AND user_id = auth.uid()
        )
    );

-- INSERT policy for companies - can create new companies
CREATE POLICY "strict_company_insert_isolation"
    ON companies FOR INSERT
    WITH CHECK (true);  -- Anyone can create a company, the trigger will set user_id

-- UPDATE policy for companies - only company owner can update
CREATE POLICY "strict_company_update_isolation"
    ON companies FOR UPDATE
    USING (
        user_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = companies.id
            AND user_id = auth.uid()
            AND role = 'owner'
        )
    );

-- DELETE policy for companies - only company owner can delete
CREATE POLICY "strict_company_delete_isolation"
    ON companies FOR DELETE
    USING (
        user_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = companies.id
            AND user_id = auth.uid()
            AND role = 'owner'
        )
    );

-- Company members policies for proper isolation
-- SELECT policy - only see your own memberships
CREATE POLICY "strict_members_select_isolation"
    ON company_members FOR SELECT
    USING (
        user_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM company_members cm
            WHERE cm.company_id = company_members.company_id
            AND cm.user_id = auth.uid()
            AND cm.role IN ('owner', 'admin')
        )
    );

-- INSERT policy - only company owners/admins can add members
CREATE POLICY "strict_members_insert_isolation"
    ON company_members FOR INSERT
    WITH CHECK (
        (auth.uid() = user_id) OR  -- Can add yourself (for company creators)
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = company_members.company_id
            AND user_id = auth.uid()
            AND role IN ('owner', 'admin')
        )
    );

-- UPDATE policy - only company owners/admins can update members
CREATE POLICY "strict_members_update_isolation"
    ON company_members FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = company_members.company_id
            AND user_id = auth.uid()
            AND role IN ('owner', 'admin')
        )
    );

-- DELETE policy - owners can remove members, or members can remove themselves
CREATE POLICY "strict_members_delete_isolation"
    ON company_members FOR DELETE
    USING (
        user_id = auth.uid() OR  -- Can remove yourself
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = company_members.company_id
            AND user_id = auth.uid()
            AND role IN ('owner', 'admin')
        )
    );

-- Add trigger to ensure user_id is set in companies table
CREATE OR REPLACE FUNCTION ensure_company_user_and_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- Set the user_id to the current user
    NEW.user_id := auth.uid();
    RETURN NEW;
END;
$$;

-- Ensure the trigger is created
DROP TRIGGER IF EXISTS before_company_insert ON companies;
CREATE TRIGGER before_company_insert
    BEFORE INSERT ON companies
    FOR EACH ROW
    EXECUTE FUNCTION ensure_company_user_and_owner();

-- Function to fix existing companies that may have incorrect policies
CREATE OR REPLACE FUNCTION fix_existing_companies()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    company_rec RECORD;
BEGIN
    -- For each company
    FOR company_rec IN SELECT * FROM companies
    LOOP
        -- Ensure company has at least one owner in company_members
        IF NOT EXISTS (
            SELECT 1 FROM company_members 
            WHERE company_id = company_rec.id 
            AND role = 'owner'
        ) THEN
            -- Add the company's user_id as owner if set
            IF company_rec.user_id IS NOT NULL THEN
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
            END IF;
        END IF;
    END LOOP;
END;
$$;

-- Run the fix function
SELECT fix_existing_companies();

-- Update all client-related tables to use strict RLS policies
-- Clients table
DROP POLICY IF EXISTS "Users can view their company's clients" ON clients;
DROP POLICY IF EXISTS "Users can create clients for their company" ON clients;
DROP POLICY IF EXISTS "Users can update their company's clients" ON clients;
DROP POLICY IF EXISTS "Users can delete their company's clients" ON clients;
DROP POLICY IF EXISTS "Clients access policy" ON clients;
DROP POLICY IF EXISTS "Users can view clients from their companies" ON clients;

CREATE POLICY "strict_clients_select_isolation"
    ON clients FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = clients.company_id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "strict_clients_insert_isolation"
    ON clients FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = clients.company_id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "strict_clients_update_isolation"
    ON clients FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = clients.company_id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "strict_clients_delete_isolation"
    ON clients FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = clients.company_id
            AND user_id = auth.uid()
            AND role IN ('owner', 'admin')
        )
    );

-- Messages table
DROP POLICY IF EXISTS "Messages access policy" ON messages;
DROP POLICY IF EXISTS "Users can view messages from their companies" ON messages;

CREATE POLICY "strict_messages_isolation"
    ON messages FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = messages.company_id
            AND user_id = auth.uid()
        )
    );

-- Generators table
DROP POLICY IF EXISTS "Generators access policy" ON generators;
DROP POLICY IF EXISTS "Users can view generators from their companies" ON generators;

CREATE POLICY "strict_generators_isolation"
    ON generators FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = generators.company_id
            AND user_id = auth.uid()
        )
    ); 