-- This script fixes existing message read_at values and client unread_count values
-- Run this once in the Supabase SQL editor to repair any inconsistencies

-- First, update read_at for all outbound messages to be non-null
-- Outbound messages are always considered "read"
UPDATE messages
SET read_at = created_at
WHERE direction = 'outbound'
AND read_at IS NULL;

-- Next, run the refresh function to update all client unread counts
SELECT refresh_all_unread_counts();

-- Log the results of the operation
SELECT 
  c.id,
  c.name,
  c.unread_count,
  (SELECT COUNT(*) FROM messages WHERE client_id = c.id AND direction = 'inbound' AND read_at IS NULL) as actual_unread
FROM clients c
ORDER BY c.unread_count DESC; 