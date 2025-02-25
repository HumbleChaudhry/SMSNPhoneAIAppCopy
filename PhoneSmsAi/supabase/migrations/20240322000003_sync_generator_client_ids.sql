-- Function to sync client_ids array with generator_instances
CREATE OR REPLACE FUNCTION sync_generator_client_ids()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Add new client_id to array
    UPDATE generators 
    SET client_ids = array_append(COALESCE(client_ids, '{}'), NEW.client_id)
    WHERE id = NEW.generator_id;
  ELSIF TG_OP = 'DELETE' THEN
    -- Remove client_id from array
    UPDATE generators 
    SET client_ids = array_remove(COALESCE(client_ids, '{}'), OLD.client_id)
    WHERE id = OLD.generator_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for syncing on insert/delete
DROP TRIGGER IF EXISTS sync_client_ids ON generator_instances;
CREATE TRIGGER sync_client_ids
  AFTER INSERT OR DELETE ON generator_instances
  FOR EACH ROW
  EXECUTE FUNCTION sync_generator_client_ids();

-- Sync existing data
UPDATE generators g
SET client_ids = ARRAY(
  SELECT DISTINCT gi.client_id 
  FROM generator_instances gi 
  WHERE gi.generator_id = g.id
); 