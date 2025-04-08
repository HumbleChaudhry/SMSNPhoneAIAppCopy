-- Fix for sending to unknown numbers - update activities table constraints
-- This ensures messages to unknown numbers can properly create activities

-- First, check the structure of activities table and provide default values
ALTER TABLE activities ALTER COLUMN title SET DEFAULT 'Message activity';

-- Create a function to handle direct messages to unknown numbers
CREATE OR REPLACE FUNCTION handle_message_to_unknown(
  p_body TEXT,
  p_to_number TEXT,
  p_company_id UUID,
  p_from_number TEXT DEFAULT NULL
) RETURNS JSONB AS $$
DECLARE
  v_from_number TEXT;
  v_message_id UUID;
  v_result JSONB;
BEGIN
  -- If from_number is not provided, get the company's Twilio number
  IF p_from_number IS NULL THEN
    SELECT twilio_phone_number INTO v_from_number
    FROM companies 
    WHERE id = p_company_id;
    
    IF v_from_number IS NULL THEN
      RAISE EXCEPTION 'Company does not have a Twilio phone number configured';
    END IF;
  ELSE
    v_from_number := p_from_number;
  END IF;
  
  -- Insert the message
  WITH inserted_message AS (
    INSERT INTO messages (
      client_id,
      company_id,
      body,
      direction,
      status,
      from_number,
      to_number
    ) VALUES (
      NULL, -- No client ID for unknown numbers
      p_company_id,
      p_body,
      'outbound',
      'pending',
      v_from_number,
      p_to_number
    )
    RETURNING *
  )
  SELECT row_to_json(inserted_message)::JSONB INTO v_result FROM inserted_message;
  
  -- Get the message ID
  v_message_id := (v_result->>'id')::UUID;
  
  -- Create activity record manually with all required fields
  INSERT INTO activities (
    company_id,
    activity_type,
    title,           -- Provide a title to avoid not-null constraint
    description,
    reference_id,
    reference_type,
    status
  ) VALUES (
    p_company_id,
    'message',
    'Message to ' || p_to_number,
    LEFT(p_body, 100),
    v_message_id,
    'message',
    'completed'
  );
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Ensure any messages without activities get default ones
CREATE OR REPLACE FUNCTION ensure_message_activity() RETURNS TRIGGER AS $$
BEGIN
  -- Create an activity if none exists
  IF NOT EXISTS (
    SELECT 1 FROM activities 
    WHERE reference_id = NEW.id AND reference_type = 'message'
  ) THEN
    INSERT INTO activities (
      company_id,
      activity_type,
      title,
      description,
      reference_id,
      reference_type,
      status
    ) VALUES (
      NEW.company_id,
      'message',
      CASE 
        WHEN NEW.client_id IS NOT NULL THEN 'Message activity'
        WHEN NEW.to_number IS NOT NULL THEN 'Message to ' || NEW.to_number
        ELSE 'Message activity'
      END,
      LEFT(NEW.body, 100),
      NEW.id,
      'message',
      'completed'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to ensure all messages have activities
DROP TRIGGER IF EXISTS ensure_message_activity_trigger ON messages;
CREATE TRIGGER ensure_message_activity_trigger
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION ensure_message_activity(); 