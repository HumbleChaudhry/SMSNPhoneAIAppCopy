-- Create clients table
CREATE TABLE IF NOT EXISTS clients (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT NOT NULL,
    address TEXT,
    last_contact TIMESTAMP WITH TIME ZONE,
    next_contact TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    status TEXT DEFAULT 'active',
    tags TEXT[],
    metadata JSONB DEFAULT '{}'::jsonb
);

-- Create RLS policies
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- Drop ALL existing policies
DROP POLICY IF EXISTS "Users can view their company's clients" ON clients;
DROP POLICY IF EXISTS "Users can create clients for their company" ON clients;
DROP POLICY IF EXISTS "Users can update their company's clients" ON clients;
DROP POLICY IF EXISTS "Users can delete their company's clients" ON clients;

-- Create the policies
CREATE POLICY "Users can view their company's clients" ON clients
    FOR SELECT
    USING (
        company_id IN (
            SELECT id FROM companies WHERE owner_id = auth.uid()
        )
    );

-- Policy for inserting clients
CREATE POLICY "Users can create clients for their company"
    ON clients FOR INSERT
    WITH CHECK (
        company_id IN (
            SELECT id FROM companies WHERE owner_id = auth.uid()
        )
    );

-- Policy for updating clients
CREATE POLICY "Users can update their company's clients"
    ON clients FOR UPDATE
    USING (
        company_id IN (
            SELECT id FROM companies WHERE owner_id = auth.uid()
        )
    )
    WITH CHECK (
        company_id IN (
            SELECT id FROM companies WHERE owner_id = auth.uid()
        )
    );

-- Policy for deleting clients
CREATE POLICY "Users can delete their company's clients"
    ON clients FOR DELETE
    USING (
        company_id IN (
            SELECT id FROM companies WHERE owner_id = auth.uid()
        )
    );

-- Drop existing indexes
DROP INDEX IF EXISTS idx_clients_company_id;
DROP INDEX IF EXISTS idx_clients_phone;
DROP INDEX IF EXISTS idx_clients_email;
DROP INDEX IF EXISTS idx_clients_status;

-- Create indexes
CREATE INDEX idx_clients_company_id ON clients(company_id);
CREATE INDEX idx_clients_phone ON clients(phone);
CREATE INDEX idx_clients_email ON clients(email);
CREATE INDEX idx_clients_status ON clients(status);

-- Create trigger for updating updated_at
CREATE TRIGGER update_clients_updated_at
    BEFORE UPDATE ON clients
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column(); 