-- Add missing columns to match our code
ALTER TABLE generators 
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES companies(id),
  ADD COLUMN IF NOT EXISTS client_id uuid REFERENCES clients(id),
  ADD COLUMN IF NOT EXISTS client_name text,
  ADD COLUMN IF NOT EXISTS isactive boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS last_run timestamp with time zone,
  ADD COLUMN IF NOT EXISTS next_run timestamp with time zone,
  ADD COLUMN IF NOT EXISTS last_message text;

-- Update existing rows
UPDATE generators SET 
  isactive = true 
WHERE isactive IS NULL;

-- Add NOT NULL constraints after setting defaults
ALTER TABLE generators
  ALTER COLUMN client_id SET NOT NULL,
  ALTER COLUMN isactive SET NOT NULL;

-- Add RLS policies
ALTER TABLE generators ENABLE ROW LEVEL SECURITY; 