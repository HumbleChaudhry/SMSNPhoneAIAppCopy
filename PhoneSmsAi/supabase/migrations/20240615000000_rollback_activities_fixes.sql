-- Rollback the changes from 20240610000000_fix_activities_messages_for_unknown.sql

-- Remove trigger that was added
DROP TRIGGER IF EXISTS ensure_message_activity_trigger ON messages;

-- Drop the function that was added
DROP FUNCTION IF EXISTS ensure_message_activity();

-- Drop the function for handling unknown numbers
DROP FUNCTION IF EXISTS handle_message_to_unknown(TEXT, TEXT, UUID, TEXT);

-- Revert any table alterations
ALTER TABLE activities ALTER COLUMN title DROP DEFAULT; 