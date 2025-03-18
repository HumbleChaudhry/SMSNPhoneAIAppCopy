-- This migration modifies the previous one to ensure both inbound and outbound messages
-- create proper activities with client names

-- Drop existing message activity trigger
DROP TRIGGER IF EXISTS message_activity_with_name_trigger ON messages;
DROP FUNCTION IF EXISTS create_message_activity_with_name();

-- Create better activity function that handles both inbound and outbound messages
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
  
  -- Create different activity records based on message direction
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
    CASE
      WHEN NEW.direction = 'outbound' THEN 'Message sent to ' || client_name
      WHEN NEW.direction = 'inbound' THEN 'Message received from ' || client_name
      ELSE 'Message processed for ' || client_name
    END,
    SUBSTRING(NEW.body, 1, 100),
    NEW.client_id,  -- Always reference the client
    'client'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a new trigger for ALL message activities
CREATE TRIGGER log_all_message_activities_trigger
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION log_all_message_activities(); 