-- Function to update client unread_count when messages change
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

-- Create trigger for message inserts
DROP TRIGGER IF EXISTS messages_insert_trigger ON messages;
CREATE TRIGGER messages_insert_trigger
AFTER INSERT ON messages
FOR EACH ROW
WHEN (NEW.direction = 'inbound')
EXECUTE FUNCTION update_client_unread_count();

-- Create trigger for message updates (e.g., marking as read)
DROP TRIGGER IF EXISTS messages_update_trigger ON messages;
CREATE TRIGGER messages_update_trigger
AFTER UPDATE ON messages
FOR EACH ROW
WHEN (OLD.read_at IS NULL AND NEW.read_at IS NOT NULL)
EXECUTE FUNCTION update_client_unread_count();

-- Ensure all clients have the unread_count column
ALTER TABLE clients
ADD COLUMN IF NOT EXISTS unread_count INTEGER DEFAULT 0;

-- Function to update counts for all clients (for maintenance)
CREATE OR REPLACE FUNCTION refresh_all_unread_counts()
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  client_rec RECORD;
BEGIN
  FOR client_rec IN SELECT id FROM clients
  LOOP
    PERFORM update_client_unread_count_manual(client_rec.id);
  END LOOP;
END;
$$;

-- Helper function to manually update a specific client's unread count
CREATE OR REPLACE FUNCTION update_client_unread_count_manual(client_id UUID)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  client_unread INTEGER;
BEGIN
  -- Calculate unread count
  SELECT COUNT(*) 
  INTO client_unread 
  FROM messages 
  WHERE client_id = client_id
    AND direction = 'inbound'
    AND read_at IS NULL;
  
  -- Update the client
  UPDATE clients
  SET unread_count = client_unread
  WHERE id = client_id;
END;
$$; 