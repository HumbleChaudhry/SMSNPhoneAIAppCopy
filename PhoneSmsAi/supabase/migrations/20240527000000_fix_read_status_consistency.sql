-- Set read_at to created_at for outbound messages (they're always "read")
UPDATE messages
SET read_at = created_at
WHERE direction = 'outbound'
AND read_at IS NULL;

-- Add a more comprehensive fix for unread_count calculation
CREATE OR REPLACE FUNCTION update_client_unread_count()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  client_unread INTEGER;
BEGIN
  -- Calculate unread count for the client
  SELECT COUNT(*) 
  INTO client_unread 
  FROM messages 
  WHERE client_id = COALESCE(NEW.client_id, OLD.client_id)
    AND direction = 'inbound'
    AND read_at IS NULL;
  
  -- Update the client's unread_count
  UPDATE clients
  SET unread_count = client_unread
  WHERE id = COALESCE(NEW.client_id, OLD.client_id);
  
  RETURN NEW;
END;
$$;

-- Recreate message delete trigger to update unread counts when messages are deleted
DROP TRIGGER IF EXISTS messages_delete_trigger ON messages;
CREATE TRIGGER messages_delete_trigger
AFTER DELETE ON messages
FOR EACH ROW
WHEN (OLD.direction = 'inbound')
EXECUTE FUNCTION update_client_unread_count();

-- Run a full refresh of unread counts for all clients
DO $$
DECLARE
  client_rec RECORD;
BEGIN
  FOR client_rec IN SELECT id FROM clients
  LOOP
    UPDATE clients c 
    SET unread_count = (
      SELECT COUNT(*) 
      FROM messages 
      WHERE client_id = client_rec.id 
        AND direction = 'inbound' 
        AND read_at IS NULL
    )
    WHERE c.id = client_rec.id;
  END LOOP;
END $$; 