-- Drop existing policies to rewrite them
DROP POLICY IF EXISTS "Company owners can manage memberships" ON company_members;
DROP POLICY IF EXISTS "Users can view their own company memberships" ON company_members;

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
    USING (auth.uid() = user_id);

-- Simplified company_members policies
CREATE POLICY "Users can view their memberships"
    ON company_members FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Company owners can manage memberships"
    ON company_members FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM companies
            WHERE id = company_members.company_id
            AND user_id = auth.uid()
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