-- Check if the message_direction type exists, if not create it
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'message_direction') THEN
        CREATE TYPE message_direction AS ENUM ('inbound', 'outbound');
    END IF;
END
$$;

-- Redefine the send_message_with_activity function to fix the missing 'action' column
CREATE OR REPLACE FUNCTION send_message_with_activity(
  p_company_id uuid,
  p_client_id uuid,
  p_user_id uuid, -- Can be NULL if sent by system/AI
  p_content text,
  p_direction text, -- Accept as text
  p_activity_type text, -- e.g., 'Message Sent', 'AI Response Generated'
  p_activity_title text, 
  p_activity_description text,
  p_reference_id uuid default null, -- Optional reference (e.g., meeting_id, generator_id)
  p_reference_type text default null -- Optional type ('meeting', 'generator')
)
RETURNS uuid -- Returns the ID of the newly created message
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_message_id uuid;
  v_conversation_id uuid;
  v_activity_id uuid;
  v_direction text;
BEGIN
  -- Set direction from parameter (ensure it's either 'inbound' or 'outbound')
  IF p_direction = 'inbound' THEN
    v_direction := 'inbound';
  ELSE
    v_direction := 'outbound';
  END IF;

  -- 1. Find or create conversation_id
  SELECT id INTO v_conversation_id
  FROM conversations
  WHERE company_id = p_company_id AND client_id = p_client_id;

  IF v_conversation_id IS NULL THEN
    INSERT INTO conversations (company_id, client_id)
    VALUES (p_company_id, p_client_id)
    RETURNING id INTO v_conversation_id;
  END IF;

  -- 2. Insert the message
  INSERT INTO messages (company_id, client_id, user_id, content, direction, conversation_id)
  VALUES (p_company_id, p_client_id, p_user_id, p_content, v_direction, v_conversation_id)
  RETURNING id INTO v_message_id;

  -- 3. Insert the related activity (Corrected: Removed 'action' column)
  INSERT INTO activities (company_id, user_id, client_id, activity_type, title, description, reference_id, reference_type)
  VALUES (
    p_company_id, 
    p_user_id, -- Associate activity with the user who sent/triggered it (can be null)
    p_client_id, -- Also associate with the client for filtering
    p_activity_type, 
    p_activity_title, 
    p_activity_description,
    v_message_id, -- Set message_id as reference_id
    'message'     -- Set reference_type to 'message'
    -- p_reference_id,   -- Keep original reference if needed, or use message_id
    -- p_reference_type  -- Keep original reference type if needed
  )
  RETURNING id INTO v_activity_id;
  
  -- Update the message to link to the activity (optional, if message schema supports it)
  -- UPDATE messages SET activity_id = v_activity_id WHERE id = v_message_id;

  RETURN v_message_id;
END;
$$; 