-- Fix activities-related triggers and functions
-- This migration addresses the "record new has no field name" error in message activities

-- Create or replace the function for creating activities from messages correctly
CREATE OR REPLACE FUNCTION create_activity_for_message() 
RETURNS TRIGGER AS $$
BEGIN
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
    CASE WHEN NEW.direction = 'outbound' THEN 'Sent message to client' ELSE 'Received message from client' END,
    LEFT(NEW.body, 100), -- Truncate long messages for the description
    NEW.client_id, -- Use client_id as reference
    'client'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Check if the trigger exists, drop it if it does
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'message_activity_trigger') THEN
    DROP TRIGGER message_activity_trigger ON messages;
  END IF;
END $$;

-- Create the trigger on the messages table
CREATE TRIGGER message_activity_trigger
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION create_activity_for_message(); 