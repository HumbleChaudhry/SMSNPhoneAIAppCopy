-- Create a table to track voice calls
CREATE TABLE IF NOT EXISTS call_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  call_sid TEXT NOT NULL,
  from_number TEXT NOT NULL,
  to_number TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('initiated', 'ringing', 'in-progress', 'completed', 'busy', 'failed', 'no-answer', 'canceled')),
  duration INTEGER,
  recording_url TEXT,
  recording_sid TEXT,
  source TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_by_user UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  CONSTRAINT fk_company
    FOREIGN KEY (company_id)
    REFERENCES companies(id)
    ON DELETE CASCADE
);

-- Add indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_call_logs_call_sid ON call_logs(call_sid);
CREATE INDEX IF NOT EXISTS idx_call_logs_company_id ON call_logs(company_id);
CREATE INDEX IF NOT EXISTS idx_call_logs_user_id ON call_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_call_logs_created_at ON call_logs(created_at);

-- Add RLS policy to allow authenticated users to view their company's call logs
CREATE POLICY "Users can view their company's call logs"
ON call_logs FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = call_logs.company_id
    AND user_id = auth.uid()
  )
);

-- Add RLS policy to allow authenticated users to insert call logs for their companies
CREATE POLICY "Users can insert call logs for their companies"
ON call_logs FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = call_logs.company_id
    AND user_id = auth.uid()
  )
);

-- Add RLS policy to allow authenticated users to update call logs for their companies
CREATE POLICY "Users can update call logs for their companies"
ON call_logs FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = call_logs.company_id
    AND user_id = auth.uid()
  )
);

-- Create a function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_call_logs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a trigger to update updated_at timestamp
CREATE TRIGGER update_call_logs_updated_at_trigger
BEFORE UPDATE ON call_logs
FOR EACH ROW
EXECUTE FUNCTION update_call_logs_updated_at();

COMMENT ON TABLE call_logs IS 'Logs of voice calls made through the application';
COMMENT ON COLUMN call_logs.call_sid IS 'The Twilio Call SID';
COMMENT ON COLUMN call_logs.status IS 'The status of the call (initiated, ringing, in-progress, completed, etc.)';
COMMENT ON COLUMN call_logs.duration IS 'The duration of the call in seconds';
COMMENT ON COLUMN call_logs.recording_url IS 'URL to the call recording if available';
COMMENT ON COLUMN call_logs.source IS 'The source of the call (app, client, etc.)'; 