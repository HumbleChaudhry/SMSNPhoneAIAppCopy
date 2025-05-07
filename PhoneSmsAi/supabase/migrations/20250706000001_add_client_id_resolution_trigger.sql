-- Improve the handling of NULL client_id for message processing

-- Create a function to automatically look up client_id during message insertion when client_id is NULL
CREATE OR REPLACE FUNCTION auto_fill_client_id()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  found_client_id UUID;
BEGIN
  -- Only process messages with NULL client_id
  IF NEW.client_id IS NOT NULL THEN
    RETURN NEW;
  END IF;
  
  -- Try to find a client based on phone number in the appropriate field
  -- For inbound messages, look for client with matching from_number
  -- For outbound messages, look for client with matching to_number
  IF NEW.direction = 'inbound' AND NEW.from_number IS NOT NULL THEN
    SELECT id INTO found_client_id
    FROM clients
    WHERE phone = NEW.from_number
    AND company_id = NEW.company_id
    AND status = 'active'
    LIMIT 1;
  ELSIF NEW.direction = 'outbound' AND NEW.to_number IS NOT NULL THEN
    SELECT id INTO found_client_id
    FROM clients
    WHERE phone = NEW.to_number
    AND company_id = NEW.company_id
    AND status = 'active'
    LIMIT 1;
  END IF;

  -- Set client_id if a matching client was found
  IF found_client_id IS NOT NULL THEN
    NEW.client_id := found_client_id;
  END IF;
  
  -- Ensure from_number and to_number are properly formatted for display purposes
  IF NEW.from_number IS NOT NULL AND LEFT(NEW.from_number, 1) != '+' THEN
    NEW.from_number := '+' || NEW.from_number;
  END IF;
  
  IF NEW.to_number IS NOT NULL AND LEFT(NEW.to_number, 1) != '+' THEN
    NEW.to_number := '+' || NEW.to_number;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a trigger to automatically fill client_id on message insertion
DROP TRIGGER IF EXISTS auto_fill_client_id_trigger ON messages;
CREATE TRIGGER auto_fill_client_id_trigger
BEFORE INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION auto_fill_client_id();

-- Also create a function to find messages by phone number for direct querying
-- This function doesn't require a client_id and works with just the phone number
CREATE OR REPLACE FUNCTION find_messages_by_phone(phone_param TEXT, company_id_param UUID, limit_param INT DEFAULT 100)
RETURNS TABLE (
  id UUID,
  body TEXT,
  client_id UUID,
  company_id UUID,
  direction TEXT,
  from_number TEXT,
  to_number TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  status TEXT,
  message_id TEXT,
  read_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB,
  error TEXT,
  retry_count INT,
  is_ai_response BOOLEAN,
  needs_human BOOLEAN
)
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Ensure phone_param has + prefix
  IF LEFT(phone_param, 1) != '+' THEN
    phone_param := '+' || phone_param;
  END IF;

  RETURN QUERY
  SELECT m.*
  FROM messages m
  WHERE m.company_id = company_id_param
  AND (
    (m.direction = 'inbound' AND m.from_number = phone_param) OR
    (m.direction = 'outbound' AND m.to_number = phone_param)
  )
  ORDER BY m.created_at DESC
  LIMIT limit_param;
END;
$$ LANGUAGE plpgsql; 