-- Remove redundant client_ids column
ALTER TABLE generators 
  DROP COLUMN IF EXISTS client_ids; 