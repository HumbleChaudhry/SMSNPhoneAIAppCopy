-- Fix activity titles to include client names

-- Drop existing message activity trigger
DROP TRIGGER IF EXISTS fixed_message_activity_logger ON messages;
DROP TRIGGER IF EXISTS message_universal_handler ON messages;
DROP FUNCTION IF EXISTS message_activity_log_fixed();
DROP FUNCTION IF EXISTS process_outbound_message();

-- Create better activity function with client names
CREATE OR REPLACE FUNCTION create_message_activity_with_name() 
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
  
  -- Only log activities for outbound messages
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
      'Message sent to ' || client_name, -- Include client name
      SUBSTRING(NEW.body, 1, 100),
      NEW.client_id,
      'client'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a new trigger for message activities
CREATE TRIGGER message_activity_with_name_trigger
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION create_message_activity_with_name();

-- Fix client activities to include name
DROP FUNCTION IF EXISTS create_activity_from_client() CASCADE;

CREATE OR REPLACE FUNCTION create_activity_from_client()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO activities (
    company_id,
    activity_type,
    title,
    description,
    reference_id,
    reference_type
  ) VALUES (
    NEW.company_id,
    'client',
    'New client added: ' || COALESCE(NEW.name, NEW.phone), -- Include client name
    'Client ' || COALESCE(NEW.name, NEW.phone) || ' was added',
    NEW.id,
    'client'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create client trigger if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'client_activity_trigger'
    AND tgrelid = 'clients'::regclass
  ) THEN
    CREATE TRIGGER client_activity_trigger
    AFTER INSERT ON clients
    FOR EACH ROW
    EXECUTE FUNCTION create_activity_from_client();
  END IF;
END $$;

-- Fix generator activities to include name
DROP FUNCTION IF EXISTS create_activity_from_generator() CASCADE;

CREATE OR REPLACE FUNCTION create_activity_from_generator()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO activities (
    company_id,
    activity_type,
    title,
    description,
    reference_id,
    reference_type
  ) VALUES (
    NEW.company_id,
    'generator',
    'Created generator: ' || COALESCE(NEW.name, 'Unnamed generator'), -- Include generator name
    'New content generator was created',
    NEW.id,
    'generator'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create generator trigger if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'generator_activity_trigger'
    AND tgrelid = 'generators'::regclass
  ) THEN
    CREATE TRIGGER generator_activity_trigger
    AFTER INSERT ON generators
    FOR EACH ROW
    EXECUTE FUNCTION create_activity_from_generator();
  END IF;
END $$; 