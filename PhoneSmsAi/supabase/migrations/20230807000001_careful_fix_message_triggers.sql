-- Careful fix for the "record new has no field name" error
-- This version avoids trying to disable system triggers

-- Find and drop user-defined triggers only (without disabling ALL triggers)
DO $$ 
DECLARE
    trg RECORD;
BEGIN
    -- Only target likely problematic triggers by name pattern
    FOR trg IN 
        SELECT tgname FROM pg_trigger 
        WHERE tgrelid = 'messages'::regclass
        AND tgname NOT LIKE 'RI_ConstraintTrigger_%' -- Skip system constraint triggers
        AND (
            tgname LIKE '%activity%' OR
            tgname LIKE '%message%' OR
            tgname LIKE '%insert%'
        )
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON messages', trg.tgname);
    END LOOP;
END $$;

-- Drop potentially problematic functions (one by one to avoid errors)
DO $$
BEGIN
    -- Try to drop each function but catch errors
    BEGIN
        DROP FUNCTION IF EXISTS create_activity_from_message();
    EXCEPTION WHEN OTHERS THEN
        -- Just log and continue
        RAISE NOTICE 'Could not drop function create_activity_from_message: %', SQLERRM;
    END;
    
    BEGIN
        DROP FUNCTION IF EXISTS create_activity_for_message();
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Could not drop function create_activity_for_message: %', SQLERRM;
    END;
    
    BEGIN
        DROP FUNCTION IF EXISTS log_message_activity();
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Could not drop function log_message_activity: %', SQLERRM;
    END;
    
    BEGIN
        DROP FUNCTION IF EXISTS safe_message_activity();
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Could not drop function safe_message_activity: %', SQLERRM;
    END;
END $$;

-- Create a completely safe function for activity creation
CREATE OR REPLACE FUNCTION message_activity_log_safe() 
RETURNS TRIGGER AS $$
DECLARE
    client_name TEXT;
BEGIN
    -- First get the client name safely
    SELECT COALESCE(name, 'Unknown Client') INTO client_name FROM clients WHERE id = NEW.client_id;
    
    -- Only create activity for outbound messages
    IF NEW.direction = 'outbound' THEN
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
            'send',
            'Message sent to client', -- Fixed string, no client name needed
            substring(NEW.body, 1, 100),
            NEW.client_id,
            'client'
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a new, safe trigger with a unique name
CREATE TRIGGER safe_message_activity_logger
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION message_activity_log_safe(); 