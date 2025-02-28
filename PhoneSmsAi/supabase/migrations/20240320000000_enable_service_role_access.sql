-- Enable RLS bypass for service_role on clients
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role can do anything" 
ON clients 
FOR ALL 
TO service_role 
USING (true)
WITH CHECK (true);

-- Enable RLS bypass for service_role on messages
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role can do anything with messages" 
ON messages 
FOR ALL 
TO service_role 
USING (true)
WITH CHECK (true); 