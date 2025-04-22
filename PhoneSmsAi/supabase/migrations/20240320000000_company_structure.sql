-- Create base tables if they don't exist
CREATE TABLE IF NOT EXISTS companies (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    name text NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS clients (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    name text NOT NULL,
    phone text NOT NULL,
    email text,
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS messages (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    content text NOT NULL,
    status text DEFAULT 'pending',
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS generators (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    name text NOT NULL,
    type text NOT NULL,
    settings jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT now()
);

-- Update companies table with new fields
ALTER TABLE companies ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS status text DEFAULT 'active' CHECK (status IN ('active', 'archived'));
ALTER TABLE companies ADD COLUMN IF NOT EXISTS archived_at timestamp with time zone;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS archived_reason text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS metrics jsonb DEFAULT '{}'::jsonb;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS settings jsonb DEFAULT '{}'::jsonb;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS business_hours text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS service_area text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS address text;

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_companies_user_id ON companies(user_id);
CREATE INDEX IF NOT EXISTS idx_companies_status ON companies(status);

-- Add company_id to existing tables
ALTER TABLE clients ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES companies(id);
ALTER TABLE messages ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES companies(id);
ALTER TABLE generators ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES companies(id);

-- Create company_members table for multi-user support
CREATE TABLE IF NOT EXISTS company_members (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    role text NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
    created_at timestamp with time zone DEFAULT now(),
    UNIQUE(company_id, user_id)
);

-- Add indexes for company_members
CREATE INDEX IF NOT EXISTS idx_company_members_company_id ON company_members(company_id);
CREATE INDEX IF NOT EXISTS idx_company_members_user_id ON company_members(user_id);

-- Add RLS policies for company_members
ALTER TABLE company_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own company memberships"
    ON company_members FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Company owners can manage memberships"
    ON company_members FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = company_members.company_id
            AND user_id = auth.uid()
            AND role = 'owner'
        )
    );

-- Enable RLS and add policies for companies table
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view companies they are members of"
    ON companies FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = companies.id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create companies"
    ON companies FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Company owners can update their companies"
    ON companies FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = companies.id
            AND user_id = auth.uid()
            AND role = 'owner'
        )
    );

-- Enable RLS for other tables
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE generators ENABLE ROW LEVEL SECURITY;

-- Add RLS policies for clients
CREATE POLICY "Users can view clients from their companies"
    ON clients FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = clients.company_id
            AND user_id = auth.uid()
        )
    );

-- Add RLS policies for messages
CREATE POLICY "Users can view messages from their companies"
    ON messages FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = messages.company_id
            AND user_id = auth.uid()
        )
    );

-- Add RLS policies for generators
CREATE POLICY "Users can view generators from their companies"
    ON generators FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = generators.company_id
            AND user_id = auth.uid()
        )
    ); 