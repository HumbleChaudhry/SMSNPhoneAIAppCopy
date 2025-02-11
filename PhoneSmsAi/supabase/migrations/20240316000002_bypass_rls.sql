-- First drop existing policies
DROP POLICY IF EXISTS "Enable all access for service role on clients" ON clients;
DROP POLICY IF EXISTS "Enable all access for service role on messages" ON messages;

-- Disable RLS for these tables
ALTER TABLE clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE messages DISABLE ROW LEVEL SECURITY;

-- Grant all privileges to service role
GRANT ALL PRIVILEGES ON TABLE clients TO service_role;
GRANT ALL PRIVILEGES ON TABLE messages TO service_role; 