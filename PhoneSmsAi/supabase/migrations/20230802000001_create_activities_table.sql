-- Create an activities table to track user actions
CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  activity_type TEXT NOT NULL, -- 'message', 'client', 'generator', 'settings', etc.
  action TEXT NOT NULL, -- 'create', 'update', 'delete', 'send', 'receive', 'run', etc.
  title TEXT NOT NULL,
  description TEXT,
  reference_id UUID, -- ID of the related entity (message, client, generator, etc.)
  reference_type TEXT, -- Type of the referenced entity
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS activities_company_id_idx ON activities(company_id);
CREATE INDEX IF NOT EXISTS activities_created_at_idx ON activities(created_at);
CREATE INDEX IF NOT EXISTS activities_activity_type_idx ON activities(activity_type);
CREATE INDEX IF NOT EXISTS activities_reference_id_idx ON activities(reference_id);

-- Add Row Level Security policies
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
CREATE POLICY activities_policy ON activities USING (true);

-- Create a manual function for creating activities to avoid automatic triggers that might cause loops
CREATE OR REPLACE FUNCTION log_activity(
  p_company_id UUID,
  p_activity_type TEXT,
  p_action TEXT,
  p_title TEXT,
  p_description TEXT DEFAULT NULL,
  p_reference_id UUID DEFAULT NULL,
  p_reference_type TEXT DEFAULT NULL,
  p_user_id UUID DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  activity_id UUID;
BEGIN
  INSERT INTO activities (
    company_id,
    user_id,
    activity_type,
    action,
    title,
    description,
    reference_id,
    reference_type
  ) VALUES (
    p_company_id,
    p_user_id,
    p_activity_type,
    p_action,
    p_title,
    p_description,
    p_reference_id,
    p_reference_type
  ) RETURNING id INTO activity_id;
  
  RETURN activity_id;
END;
$$ LANGUAGE plpgsql;

-- Generate some sample data instead of using triggers that may cause loops
-- Insert samples for clients
INSERT INTO activities (company_id, activity_type, action, title, reference_type)
SELECT company_id, 'client', 'create', 'Created new client', 'client'
FROM clients
LIMIT 5;

-- Insert samples for messages
INSERT INTO activities (company_id, activity_type, action, title, reference_type)
SELECT company_id, 'message', 'send', 'Sent message to client', 'message'
FROM messages
LIMIT 5;

-- Insert samples for generators
INSERT INTO activities (company_id, activity_type, action, title, reference_type)
SELECT company_id, 'generator', 'create', 'Created new message generator', 'generator'
FROM generators
LIMIT 5;

-- Insert a system activity for good measure
INSERT INTO activities (company_id, activity_type, action, title, reference_type)
SELECT id, 'system', 'create', 'Account created', 'system'
FROM companies
LIMIT 1
WHERE NOT EXISTS (SELECT 1 FROM activities WHERE activity_type = 'system'); 