-- Drop client_ids columns from both tables
ALTER TABLE generators 
DROP COLUMN IF EXISTS client_ids;

ALTER TABLE generator_instances 
DROP COLUMN IF EXISTS client_ids; 