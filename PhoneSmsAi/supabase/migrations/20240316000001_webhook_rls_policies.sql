-- Enable RLS on clients and messages tables
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Allow service role full access to clients table
CREATE POLICY "Enable all access for service role on clients"
ON clients
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Allow service role full access to messages table
CREATE POLICY "Enable all access for service role on messages"
ON messages
FOR ALL
TO service_role
USING (true)
WITH CHECK (true); 