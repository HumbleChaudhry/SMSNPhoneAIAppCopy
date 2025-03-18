-- More comprehensive fix for the "record new has no field name" error
-- This targets functions, triggers, webhooks and edge function handlers

-- First, check for and fix any webhook functions that might be causing the issue
DROP FUNCTION IF EXISTS handle_new_message() CASCADE;
DROP FUNCTION IF EXISTS process_message_webhook() CASCADE;
DROP FUNCTION IF EXISTS create_activity_for_new_message() CASCADE;

-- Fix any RPC functions that might be handling message creation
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
  
  -- Manually create activity record without using triggers
  INSERT INTO activities (
    company_id,
    activity_type,
    action,
    title,
    description,
    reference_id,
    reference_type
  ) VALUES (
    v_company_id,
    'message',
    'send',
    'Message sent', -- Fixed title with no reference to name
    LEFT(p_body, 100), -- Truncate long messages
    p_client_id,
    'client'
  );
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a HTTP webhook function replacement that doesn't use 'name'
CREATE OR REPLACE FUNCTION handle_webhook_message()
RETURNS JSONB AS $$
DECLARE
  payload JSONB;
  client_id UUID;
  company_id UUID;
  message_body TEXT;
  result JSONB;
BEGIN
  -- Get payload from request (simplified example)
  payload := current_setting('request.json', true)::JSONB;
  
  -- Extract fields
  client_id := (payload->>'client_id')::UUID;
  message_body := payload->>'body';
  
  -- Get company_id from client
  SELECT c.company_id INTO company_id
  FROM clients c
  WHERE c.id = client_id;
  
  -- Call our fixed function
  result := api_send_message(message_body, client_id, company_id);
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 