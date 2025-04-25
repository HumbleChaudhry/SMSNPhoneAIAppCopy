-- Create a table to track phone number changes
CREATE TABLE IF NOT EXISTS phone_number_changes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_number TEXT,
  action TEXT NOT NULL CHECK (action IN ('purchase', 'release')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT fk_company
    FOREIGN KEY (company_id)
    REFERENCES companies(id)
    ON DELETE CASCADE
);

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_phone_number_changes_company_id ON phone_number_changes(company_id);

-- Add RLS policy to allow authenticated users to view their company's phone number changes
CREATE POLICY "Users can view their company's phone number changes"
ON phone_number_changes FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = phone_number_changes.company_id
    AND user_id = auth.uid()
  )
);

-- Add RLS policy to allow authenticated users to insert phone number changes for their companies
CREATE POLICY "Users can record phone number changes for their companies"
ON phone_number_changes FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = phone_number_changes.company_id
    AND user_id = auth.uid()
    AND role IN ('owner', 'admin')
  )
);

COMMENT ON TABLE phone_number_changes IS 'Tracks history of phone number changes for companies';
COMMENT ON COLUMN phone_number_changes.phone_number IS 'The phone number that was purchased or released';
COMMENT ON COLUMN phone_number_changes.action IS 'The action performed (purchase or release)'; 