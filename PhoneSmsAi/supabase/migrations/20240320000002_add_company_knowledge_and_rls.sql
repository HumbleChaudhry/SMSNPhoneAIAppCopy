-- Drop existing policies first
DROP POLICY IF EXISTS "Users can view clients from their companies" ON clients;
DROP POLICY IF EXISTS "Users can view messages from their companies" ON messages;
DROP POLICY IF EXISTS "Users can view generators from their companies" ON generators;

-- Add new columns to companies table
ALTER TABLE companies ADD COLUMN IF NOT EXISTS knowledge JSONB;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS business_hours TEXT;
ALTER TABLE companies DROP COLUMN IF EXISTS service_area; -- Drop old column
ALTER TABLE companies ADD COLUMN IF NOT EXISTS service_areas TEXT[];

-- Add new columns to messages table
ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_ai_response BOOLEAN DEFAULT FALSE;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS needs_human BOOLEAN DEFAULT FALSE;

-- Re-create policies
CREATE POLICY "Users can view clients from their companies"
    ON clients FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = clients.company_id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Users can view messages from their companies"
    ON messages FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = messages.company_id
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Users can view generators from their companies"
    ON generators FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM company_members
            WHERE company_id = generators.company_id
            AND user_id = auth.uid()
        )
    ); 