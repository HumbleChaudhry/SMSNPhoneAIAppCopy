-- One-time fix for existing messages with null client_id

-- First normalize phone numbers by ensuring they all have the + prefix
UPDATE messages
SET from_number = '+' || from_number
WHERE from_number IS NOT NULL
AND LEFT(from_number, 1) != '+';

UPDATE messages
SET to_number = '+' || to_number 
WHERE to_number IS NOT NULL
AND LEFT(to_number, 1) != '+';

-- Update client_id for inbound messages where the from_number matches a client's phone
UPDATE messages m
SET client_id = c.id
FROM clients c
WHERE m.client_id IS NULL
AND m.direction = 'inbound'
AND m.from_number = c.phone
AND m.company_id = c.company_id;

-- Update client_id for outbound messages where the to_number matches a client's phone
UPDATE messages m
SET client_id = c.id
FROM clients c
WHERE m.client_id IS NULL
AND m.direction = 'outbound'
AND m.to_number = c.phone
AND m.company_id = c.company_id;

-- Log count of remaining messages with null client_id for monitoring
DO $$
DECLARE
  remaining_count INTEGER;
BEGIN
  SELECT COUNT(*) 
  INTO remaining_count
  FROM messages
  WHERE client_id IS NULL;
  
  RAISE NOTICE 'After fixing, % messages still have null client_id', remaining_count;
END $$; 