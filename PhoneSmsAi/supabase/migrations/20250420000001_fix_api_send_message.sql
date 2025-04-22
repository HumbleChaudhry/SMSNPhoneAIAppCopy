-- Fix api_send_message function to include the action column
-- This migration adds the required 'action' column to the activities insert in api_send_message

-- Update the api_send_message function with action column support
CREATE OR REPLACE FUNCTION api_send_message(
  p_body TEXT,
  p_client_id UUID,
  p_company_id UUID DEFAULT NULL
) RETURNS JSONB AS $$
DECLARE
  v_company_id UUID;
  v_result JSONB;
  v_client JSONB;
BEGIN
  -- Get company ID from client if not provided
  IF p_company_id IS NULL THEN
    SELECT company_id INTO v_company_id FROM clients WHERE id = p_client_id;
  ELSE
    v_company_id := p_company_id;
  END IF;
  
  -- Insert the message directly
  WITH inserted_message AS (
    INSERT INTO messages (
      client_id,
      company_id,
      body,
      direction,
      status
    ) VALUES (
      p_client_id,
      v_company_id,
      p_body,
      'outbound',
      'sent'
    )
    RETURNING *
  )
  SELECT row_to_json(inserted_message)::JSONB INTO v_result FROM inserted_message;
  
  -- Manually create activity record with action column
  INSERT INTO activities (
    company_id,
    activity_type,
    action,         -- Added this column
    title,
    description,
    reference_id,
    reference_type,
    client_id       -- Add client_id if the column exists
  ) 
  SELECT
    v_company_id,
    'message',
    'send',         -- Set action
    'Message sent', -- Fixed title with no reference to name
    LEFT(p_body, 100), -- Truncate long messages
    p_client_id,
    'client',
    p_client_id     -- Set client_id
  WHERE EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'activities' AND column_name = 'client_id'
  );

  -- If client_id column doesn't exist in activities, insert without it
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'activities' AND column_name = 'client_id'
  ) THEN
    INSERT INTO activities (
      company_id,
      activity_type,
      action,         -- Added this column
      title,
      description,
      reference_id,
      reference_type
    ) VALUES (
      v_company_id,
      'message',
      'send',         -- Set action
      'Message sent', -- Fixed title with no reference to name
      LEFT(p_body, 100), -- Truncate long messages
      p_client_id,
      'client'
    );
  END IF;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 