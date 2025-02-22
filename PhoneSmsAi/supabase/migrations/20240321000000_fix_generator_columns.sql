-- Fix column names and types
ALTER TABLE generators 
  DROP COLUMN IF EXISTS isactive,
  ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_generators_is_active ON generators(is_active); 