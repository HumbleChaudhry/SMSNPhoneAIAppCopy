-- Ensure the unread_count column exists
ALTER TABLE clients
ADD COLUMN IF NOT EXISTS unread_count INTEGER DEFAULT 0;

-- Create an index for faster queries
CREATE INDEX IF NOT EXISTS idx_clients_unread_count ON clients(unread_count);

-- Fix any existing data with NULL values
UPDATE clients SET unread_count = 0 WHERE unread_count IS NULL;

-- Recalculate all unread counts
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