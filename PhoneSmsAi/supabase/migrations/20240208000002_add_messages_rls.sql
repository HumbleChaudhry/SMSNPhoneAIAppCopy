-- Enable RLS
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can insert their own messages"
ON messages FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = company_id);

CREATE POLICY "Users can view their own messages"
ON messages FOR SELECT
TO authenticated
USING (auth.uid() = company_id);

-- Add company_id column if not exists
ALTER TABLE messages ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id); 