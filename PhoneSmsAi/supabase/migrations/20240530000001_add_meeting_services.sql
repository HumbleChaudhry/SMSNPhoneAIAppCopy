-- Add meeting_services table if it doesn't exist
CREATE TABLE IF NOT EXISTS meeting_types (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  duration integer DEFAULT 60,
  color text DEFAULT '#8F0B0B',
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_meeting_types_company_id ON meeting_types(company_id);

-- Ensure meeting_type_id exists in meetings table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'meetings' AND column_name = 'meeting_type_id') THEN
        ALTER TABLE meetings ADD COLUMN meeting_type_id uuid REFERENCES meeting_types(id) ON DELETE SET NULL;
    END IF;
END$$;

-- Add is_virtual column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'meetings' AND column_name = 'is_virtual') THEN
        ALTER TABLE meetings ADD COLUMN is_virtual boolean DEFAULT false;
    END IF;
END$$;

-- Insert some default meeting types for testing if table is empty
INSERT INTO meeting_types (company_id, name, duration, color, description)
SELECT 
  c.id, 
  'Initial Consultation', 
  60, 
  '#8F0B0B', 
  'First meeting with a new client'
FROM 
  companies c
WHERE 
  NOT EXISTS (SELECT 1 FROM meeting_types WHERE company_id = c.id)
LIMIT 1;

INSERT INTO meeting_types (company_id, name, duration, color, description)
SELECT 
  c.id, 
  'Follow-up', 
  30, 
  '#4A6D8C', 
  'Follow-up appointment'
FROM 
  companies c
WHERE 
  NOT EXISTS (SELECT 1 FROM meeting_types WHERE company_id = c.id AND name = 'Follow-up')
LIMIT 1;

INSERT INTO meeting_types (company_id, name, duration, color, description)
SELECT 
  c.id, 
  'Phone Call', 
  15, 
  '#218380', 
  'Quick phone call with client'
FROM 
  companies c
WHERE 
  NOT EXISTS (SELECT 1 FROM meeting_types WHERE company_id = c.id AND name = 'Phone Call')
LIMIT 1;

COMMENT ON TABLE meeting_types IS 'Meeting service types available for scheduling';
COMMENT ON COLUMN meeting_types.duration IS 'Default duration in minutes';
COMMENT ON COLUMN meeting_types.color IS 'Display color for this service type';
COMMENT ON COLUMN meetings.is_virtual IS 'Whether this is a virtual/online meeting'; 