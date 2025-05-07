-- One-time fix to update client associations for existing messages
-- This will run once and fix any messages that have null client_id but should be associated

-- Update inbound messages (from client to company)
UPDATE messages m
SET client_id = c.id
FROM clients c
WHERE m.client_id IS NULL
AND m.from_number = c.phone
AND m.company_id = c.company_id
AND m.direction = 'inbound';

-- Update outbound messages (from company to client)  
UPDATE messages m
SET client_id = c.id
FROM clients c
WHERE m.client_id IS NULL
AND m.to_number = c.phone
AND m.company_id = c.company_id
AND m.direction = 'outbound';

-- Log the number of updated messages for admin reference
DO $$
DECLARE
  inbound_count INTEGER;
  outbound_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO inbound_count
  FROM messages m
  JOIN clients c ON m.from_number = c.phone AND m.company_id = c.company_id
  WHERE m.client_id IS NULL AND m.direction = 'inbound';
  
  SELECT COUNT(*) INTO outbound_count
  FROM messages m
  JOIN clients c ON m.to_number = c.phone AND m.company_id = c.company_id
  WHERE m.client_id IS NULL AND m.direction = 'outbound';
  
  RAISE NOTICE 'Fixed % inbound and % outbound messages', inbound_count, outbound_count;
END $$; 