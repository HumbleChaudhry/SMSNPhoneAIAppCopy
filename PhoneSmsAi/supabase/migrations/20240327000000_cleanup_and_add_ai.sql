-- First drop all existing policies
DO $$ 
BEGIN
    -- Drop policies from companies
    DROP POLICY IF EXISTS "Companies base policy" ON companies;
    DROP POLICY IF EXISTS "Users can view companies they are members of" ON companies;
    DROP POLICY IF EXISTS "Users can create companies" ON companies;
    DROP POLICY IF EXISTS "Company owners can update their companies" ON companies;
    
    -- Drop policies from company_members
    DROP POLICY IF EXISTS "Members base policy" ON company_members;
    DROP POLICY IF EXISTS "Members insert policy" ON company_members;
    DROP POLICY IF EXISTS "Members update policy" ON company_members;
    DROP POLICY IF EXISTS "Members delete policy" ON company_members;
    
    -- Drop policies from other tables
    DROP POLICY IF EXISTS "Users can view clients from their companies" ON clients;
    DROP POLICY IF EXISTS "Users can view messages from their companies" ON messages;
    DROP POLICY IF EXISTS "Users can view generators from their companies" ON generators;
EXCEPTION
    WHEN OTHERS THEN NULL;
END $$;

-- Add new columns to companies table
ALTER TABLE companies ADD COLUMN IF NOT EXISTS knowledge JSONB DEFAULT '{}'::jsonb;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS business_hours TEXT;
ALTER TABLE companies DROP COLUMN IF EXISTS service_area;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS service_areas TEXT[] DEFAULT '{}';

-- Add new columns to messages table
ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_ai_response BOOLEAN DEFAULT FALSE;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS needs_human BOOLEAN DEFAULT FALSE;

-- Enable RLS on all tables
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE generators ENABLE ROW LEVEL SECURITY;

-- Create new policies
CREATE POLICY "Companies access policy"
    ON companies FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = companies.id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Members access policy"
    ON company_members FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM companies
            WHERE id = company_members.company_id
            AND user_id = auth.uid()
        )
        OR user_id = auth.uid()
    );

CREATE POLICY "Clients access policy"
    ON clients FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = clients.company_id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Messages access policy"
    ON messages FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = messages.company_id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Generators access policy"
    ON generators FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = generators.company_id
            AND user_id = auth.uid()
        )
    ); 