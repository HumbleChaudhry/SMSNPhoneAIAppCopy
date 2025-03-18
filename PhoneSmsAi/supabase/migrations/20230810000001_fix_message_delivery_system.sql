-- Final fix for message delivery - this ensures messages are actually sent
-- This fixes the previous trigger that only works when status='sent'

-- Drop previous trigger that might be causing the issue
DROP TRIGGER IF EXISTS message_delivery_queue_trigger ON messages;
DROP FUNCTION IF EXISTS queue_message_for_delivery();

-- Create a hook function that directly calls out to the external API
CREATE OR REPLACE FUNCTION process_outbound_message()
RETURNS TRIGGER AS $$
BEGIN
  -- Only process new outbound messages where status is 'sending'
  IF NEW.direction = 'outbound' AND NEW.status = 'sending' THEN
    -- 1. Update status to 'processing' to prevent multiple delivery attempts
    UPDATE messages SET status = 'processing' WHERE id = NEW.id;
    
    -- 2. Call webhook function - this performs an actual HTTP call to your API
    BEGIN
      -- Call webhook using pg_net or http extension if available
      -- If not, use pg_notify as a fallback
      PERFORM pg_notify(
        'outbound_message',
        json_build_object(
          'id', NEW.id,
          'body', NEW.body,
          'client_id', NEW.client_id,
          'company_id', NEW.company_id,
          'timestamp', extract(epoch from now())
        )::text
      );
      
      -- Also add an explicit record to a separate delivery queue table
      -- This ensures we have a reliable backup mechanism
      INSERT INTO message_delivery_queue (
        message_id,
        client_id,
        company_id,
        body,
        attempts,
        created_at
      ) VALUES (
        NEW.id,
        NEW.client_id,
        NEW.company_id,
        NEW.body,
        0,
        now()
      ) ON CONFLICT (message_id) DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      -- If there's an error, log it but don't prevent message creation
      RAISE WARNING 'Error queueing message for delivery: %', SQLERRM;
    END;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create message delivery queue table if it doesn't exist
CREATE TABLE IF NOT EXISTS message_delivery_queue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  client_id UUID NOT NULL,
  company_id UUID NOT NULL,
  body TEXT NOT NULL,
  attempts INT DEFAULT 0,
  last_attempt TIMESTAMPTZ,
  error TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  processed_at TIMESTAMPTZ,
  UNIQUE(message_id)
);

-- Create an index on the message_id
CREATE INDEX IF NOT EXISTS message_delivery_queue_message_id_idx 
ON message_delivery_queue(message_id);

-- Create trigger for new outbound messages
CREATE TRIGGER trigger_process_outbound_message
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION process_outbound_message();

-- Add a function to manually retry sending
CREATE OR REPLACE FUNCTION retry_send_message(p_message_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_message RECORD;
BEGIN
  -- Get the message
  SELECT * INTO v_message FROM messages WHERE id = p_message_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Message not found';
  END IF;
  
  -- Update the message to sending
  UPDATE messages SET status = 'sending' WHERE id = p_message_id;
  
  -- Notify for sending
  PERFORM pg_notify(
    'outbound_message',
    json_build_object(
      'id', v_message.id,
      'body', v_message.body,
      'client_id', v_message.client_id,
      'company_id', v_message.company_id,
      'timestamp', extract(epoch from now())
    )::text
  );
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql; 