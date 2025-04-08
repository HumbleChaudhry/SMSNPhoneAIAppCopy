-- Create a function that handles both message insertion and activity creation
CREATE OR REPLACE FUNCTION send_message_with_activity(
  p_body TEXT,
  p_company_id UUID,
  p_to_number TEXT,
  p_from_number TEXT,
  p_title TEXT DEFAULT NULL,
  p_description TEXT DEFAULT NULL
) RETURNS JSONB AS $$
DECLARE
  v_message_id UUID;
  v_result JSONB;
  v_title TEXT;
  v_description TEXT;
BEGIN
  -- Set defaults if not provided
  v_title := COALESCE(p_title, 'Message sent to ' || p_to_number);
  v_description := COALESCE(p_description, LEFT(p_body, 100));
  
  -- Insert the message
  INSERT INTO messages (
    body,
    company_id,
    client_id,
    from_number,
    to_number,
    direction,
    status
  ) VALUES (
    p_body,
    p_company_id,
    NULL, -- No client for unknown numbers
    p_from_number,
    p_to_number,
    'outbound',
    'sent'
  )
  RETURNING id INTO v_message_id;
  
  -- Create the activity with explicit title
  INSERT INTO activities (
    company_id,
    activity_type,
    title,
    description,
    reference_id,
    reference_type
  ) VALUES (
    p_company_id,
    'message',
    v_title,
    v_description,
    v_message_id,
    'message'
  );
  
  -- Get the message data
  SELECT row_to_json(m)::JSONB INTO v_result
  FROM messages m
  WHERE m.id = v_message_id;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 