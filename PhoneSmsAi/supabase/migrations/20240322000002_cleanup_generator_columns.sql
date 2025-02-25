-- Remove redundant client columns from generators
ALTER TABLE generators 
  DROP COLUMN IF EXISTS client_id,
  DROP COLUMN IF EXISTS client_name;

-- Ensure client_ids exists and has proper type
ALTER TABLE generators
  ADD COLUMN IF NOT EXISTS client_ids uuid[] DEFAULT '{}'; 