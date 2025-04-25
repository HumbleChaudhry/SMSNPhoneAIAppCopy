-- Migration: 20250507000001_auto_associate_messages_with_clients.sql
-- Description: Automatically associates messages with clients after client creation

-- Step 1: Create a function that will update message client_ids when a client is created
CREATE OR REPLACE FUNCTION associate_messages_with_new_client()
RETURNS TRIGGER AS $$
BEGIN
  -- Update outbound messages where the client is the recipient
  UPDATE messages
  SET client_id = NEW.id
  WHERE 
    company_id = NEW.company_id AND
    client_id IS NULL AND
    direction = 'outbound' AND
    to_number = NEW.phone;
    
  -- Update inbound messages where the client is the sender
  UPDATE messages
  SET client_id = NEW.id
  WHERE 
    company_id = NEW.company_id AND
    client_id IS NULL AND
    direction = 'inbound' AND
    from_number = NEW.phone;
    
  -- Also check for messages using metadata.from/to fields
  UPDATE messages
  SET client_id = NEW.id
  WHERE 
    company_id = NEW.company_id AND
    client_id IS NULL AND
    direction = 'inbound' AND
    metadata->'from' = to_jsonb(NEW.phone);
    
  UPDATE messages
  SET client_id = NEW.id
  WHERE 
    company_id = NEW.company_id AND
    client_id IS NULL AND
    direction = 'outbound' AND
    metadata->'to' = to_jsonb(NEW.phone);
    
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 2: Create trigger to run after a client is inserted
DROP TRIGGER IF EXISTS associate_messages_after_client_insert ON clients;
CREATE TRIGGER associate_messages_after_client_insert
  AFTER INSERT ON clients
  FOR EACH ROW
  EXECUTE FUNCTION associate_messages_with_new_client();

-- Step 3: Create a function that can be called directly to associate messages with a client
CREATE OR REPLACE FUNCTION associate_messages_with_client(client_id_param UUID)
RETURNS INTEGER AS $$
DECLARE
  client_record RECORD;
  updated_count INTEGER := 0;
  count1 INTEGER := 0;
  count2 INTEGER := 0;
  count3 INTEGER := 0;
  count4 INTEGER := 0;
BEGIN
  -- Get the client record
  SELECT * INTO client_record FROM clients WHERE id = client_id_param;
  
  IF client_record IS NULL THEN
    RAISE EXCEPTION 'Client with ID % not found', client_id_param;
  END IF;
  
  -- Update outbound messages where the client is the recipient
  WITH updated AS (
    UPDATE messages
    SET client_id = client_record.id
    WHERE 
      company_id = client_record.company_id AND
      client_id IS NULL AND
      direction = 'outbound' AND
      to_number = client_record.phone
    RETURNING id
  )
  SELECT COUNT(*) INTO count1 FROM updated;
  
  -- Update inbound messages where the client is the sender
  WITH updated AS (
    UPDATE messages
    SET client_id = client_record.id
    WHERE 
      company_id = client_record.company_id AND
      client_id IS NULL AND
      direction = 'inbound' AND
      from_number = client_record.phone
    RETURNING id
  )
  SELECT COUNT(*) INTO count2 FROM updated;
  
  -- Also check for messages using metadata.from/to fields
  WITH updated AS (
    UPDATE messages
    SET client_id = client_record.id
    WHERE 
      company_id = client_record.company_id AND
      client_id IS NULL AND
      direction = 'inbound' AND
      metadata->'from' = to_jsonb(client_record.phone)
    RETURNING id
  )
  SELECT COUNT(*) INTO count3 FROM updated;
  
  WITH updated AS (
    UPDATE messages
    SET client_id = client_record.id
    WHERE 
      company_id = client_record.company_id AND
      client_id IS NULL AND
      direction = 'outbound' AND
      metadata->'to' = to_jsonb(client_record.phone)
    RETURNING id
  )
  SELECT COUNT(*) INTO count4 FROM updated;
  
  updated_count := count1 + count2 + count3 + count4;
  
  RETURN updated_count;
END;
$$ LANGUAGE plpgsql;

-- Grant permissions for the function to be called by authenticated users
GRANT EXECUTE ON FUNCTION associate_messages_with_client(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION associate_messages_with_client(UUID) TO anon;

-- Run the function on all existing clients to fix any existing messages
DO $$
DECLARE
  client_rec RECORD;
  updated_count INTEGER;
  total_updated INTEGER := 0;
BEGIN
  FOR client_rec IN SELECT id FROM clients LOOP
    SELECT associate_messages_with_client(client_rec.id) INTO updated_count;
    total_updated := total_updated + updated_count;
  END LOOP;
  
  RAISE NOTICE 'Updated % message records for existing clients', total_updated;
END;
$$; 