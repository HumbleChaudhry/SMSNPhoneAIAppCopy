-- Fix the column mismatch in activity trigger function
-- The error shows 'column "action" of relation "activities" does not exist'

-- First, let's check the actual structure of the activities table
DO $$
DECLARE
    action_exists BOOLEAN;
BEGIN
    -- Check if 'action' column exists
    SELECT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'activities' AND column_name = 'action'
    ) INTO action_exists;
    
    RAISE NOTICE 'Action column exists: %', action_exists;
END $$;

-- Drop the previous trigger and function
DROP TRIGGER IF EXISTS safe_message_activity_logger ON messages;
DROP FUNCTION IF EXISTS message_activity_log_safe();

-- Create a fixed function without the 'action' column
CREATE OR REPLACE FUNCTION message_activity_log_fixed() 
RETURNS TRIGGER AS $$
BEGIN
    -- Only create activity for outbound messages
    IF NEW.direction = 'outbound' THEN
        INSERT INTO activities (
            company_id,
            activity_type,
            title,
            description,
            reference_id,
            reference_type
        ) VALUES (
            NEW.company_id,
            'message',
            'Message sent to client',
            substring(NEW.body, 1, 100),
            NEW.client_id,
            'client'
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a new trigger with a unique name
CREATE TRIGGER fixed_message_activity_logger
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION message_activity_log_fixed(); 