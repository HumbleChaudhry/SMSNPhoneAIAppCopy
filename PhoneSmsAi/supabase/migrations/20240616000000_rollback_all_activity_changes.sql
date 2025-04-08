-- Rollback all activity-related changes from previous migrations
-- This undoes changes from:
-- 20240610000000_fix_activities_messages_for_unknown.sql
-- 20240615000000_rollback_activities_fixes.sql 
-- 20240615000001_add_send_message_with_activity.sql 
-- 20240615000002_fix_activity_creation_for_unknown.sql

-- First check for any custom-named triggers
DO $$ 
DECLARE
    trg RECORD;
BEGIN
    -- Go through all user-defined triggers on messages table
    FOR trg IN 
        SELECT tgname FROM pg_trigger 
        WHERE tgrelid = 'messages'::regclass
        AND tgname NOT LIKE 'RI_ConstraintTrigger_%' -- Skip system constraint triggers
        AND (
            tgname LIKE '%activity%' OR
            tgname LIKE '%message%' OR
            tgname LIKE '%log%' OR
            tgname LIKE '%ensure%'
        )
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON messages', trg.tgname);
        RAISE NOTICE 'Dropped trigger: %', trg.tgname;
    END LOOP;
END $$;

-- Drop specific triggers and functions from the migrations
DROP TRIGGER IF EXISTS ensure_message_activity_trigger ON messages;
DROP TRIGGER IF EXISTS log_all_message_activities_trigger ON messages;
DROP TRIGGER IF EXISTS message_activity_trigger ON messages;

-- Drop all functions created or modified in those migrations
DROP FUNCTION IF EXISTS ensure_message_activity() CASCADE;
DROP FUNCTION IF EXISTS handle_message_to_unknown(TEXT, TEXT, UUID, TEXT) CASCADE;
DROP FUNCTION IF EXISTS send_message_with_activity(TEXT, UUID, TEXT, TEXT, TEXT, TEXT) CASCADE;
DROP FUNCTION IF EXISTS log_all_message_activities() CASCADE;
DROP FUNCTION IF EXISTS execute_sql(TEXT) CASCADE;
DROP FUNCTION IF EXISTS create_message_activity_with_name() CASCADE;

-- Restore original message activity function and trigger
DO $$ 
BEGIN
  -- Only restore the original function if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'log_all_message_activities') THEN
    -- This is based on the original function from 20230812000001_include_inbound_messages.sql
    CREATE OR REPLACE FUNCTION log_all_message_activities() 
    RETURNS TRIGGER AS $$
    DECLARE
      client_name TEXT;
    BEGIN
      -- Get the client name
      SELECT name INTO client_name FROM clients WHERE id = NEW.client_id;
      
      -- If name is null, use phone number or 'Unknown client'
      IF client_name IS NULL THEN
        SELECT COALESCE(phone, 'Unknown client') INTO client_name FROM clients WHERE id = NEW.client_id;
      END IF;
      
      -- Only create activity if client_id is not null
      IF NEW.client_id IS NOT NULL THEN
        -- Create different activity records based on message direction
        INSERT INTO activities (
          company_id,
          activity_type,
          action,
          title,
          description,
          reference_id,
          reference_type
        ) VALUES (
          NEW.company_id,
          'message',
          CASE WHEN NEW.direction = 'outbound' THEN 'send' ELSE 'receive' END,
          CASE
            WHEN NEW.direction = 'outbound' THEN 'Message sent to ' || client_name
            WHEN NEW.direction = 'inbound' THEN 'Message received from ' || client_name
            ELSE 'Message processed for ' || client_name
          END,
          SUBSTRING(NEW.body, 1, 100),
          NEW.client_id,
          'client'
        );
      END IF;
      
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
    
    -- Create the trigger
    CREATE TRIGGER log_all_message_activities_trigger
    AFTER INSERT ON messages
    FOR EACH ROW
    EXECUTE FUNCTION log_all_message_activities();
    
    RAISE NOTICE 'Restored original message activity function and trigger';
  END IF;
END $$;

-- Revert any table alterations
ALTER TABLE activities ALTER COLUMN title DROP DEFAULT;

-- Make sure activities table is in the original state
-- by checking if 'action' column exists and not trying to modify if it does
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'activities' AND column_name = 'action'
  ) THEN
    -- 'action' column exists, don't try to alter it
    RAISE NOTICE 'Activities table has action column, no change needed';
  ELSE
    -- If somehow the action column was dropped, this would re-add it
    -- (unlikely but included for completeness)
    RAISE NOTICE 'Activities table missing action column - your DB might be in an unexpected state';
  END IF;
END $$; 