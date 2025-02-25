-- Rename to 20240226_add_back_client_ids.sql to avoid version conflict
-- Add back client_ids column to generator_instances
ALTER TABLE generator_instances 
ADD COLUMN IF NOT EXISTS client_ids uuid[] DEFAULT '{}';

-- Update existing rows to have empty array if null
UPDATE generator_instances 
SET client_ids = '{}' 
WHERE client_ids IS NULL; 