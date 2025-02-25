-- Force drop everything related to client_ids sync
DROP TRIGGER IF EXISTS sync_client_ids ON generator_instances;
DROP TRIGGER IF EXISTS sync_generator_client_ids ON generator_instances;

-- Force drop the function with CASCADE
DROP FUNCTION IF EXISTS sync_generator_client_ids() CASCADE;

-- Aggressively remove all client_ids columns
ALTER TABLE generators 
DROP COLUMN IF EXISTS client_ids CASCADE;

ALTER TABLE generator_instances 
DROP COLUMN IF EXISTS client_ids CASCADE; 