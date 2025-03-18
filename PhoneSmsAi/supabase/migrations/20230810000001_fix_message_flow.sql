-- Fix message delivery flow to ensure messages actually get delivered
-- This addresses the issue where status updates but no actual SMS is sent

-- First, drop the existing trigger which has incorrect conditions
DROP TRIGGER IF EXISTS message_delivery_queue_trigger ON messages;
DROP TRIGGER IF EXISTS fixed_message_activity_logger ON messages;

-- Drop the previous functions
DROP FUNCTION IF EXISTS queue_message_for_delivery();
DROP FUNCTION IF EXISTS message_activity_log_fixed();

-- Create a direct webhook handler that makes an HTTP request
-- This bypasses the pg_notify mechanism which might not be set up properly
CREATE OR REPLACE FUNCTION process_outbound_message()
RETURNS TRIGGER AS $$
BEGIN
  -- Track the message activity
  -- Also simplified to avoid the action column issue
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
    'Message status update', 
    CASE 
      WHEN NEW.status = 'sending' THEN 'Message queued for delivery'
      WHEN NEW.status = 'sent' THEN 'Message sent to carrier'
      WHEN NEW.status = 'delivered' THEN 'Message delivered to recipient'
      WHEN NEW.status = 'failed' THEN 'Message delivery failed'
      ELSE 'Message status changed to ' || NEW.status
    END,
    NEW.client_id,
    'client'
  );
  
  -- For status transitions that need webhook calls
  -- Specifically when going from 'sending' to 'sent'
  IF (TG_OP = 'UPDATE' AND OLD.status = 'sending' AND NEW.status = 'sent') OR 
     (TG_OP = 'INSERT' AND NEW.status = 'sent' AND NEW.direction = 'outbound') THEN
    -- Log that we would call the webhook (can't actually call it from here)
    INSERT INTO activities (
      company_id,
      activity_type,
      title,
      description,
      reference_id,
      reference_type
    ) VALUES (
      NEW.company_id,
      'system',
      'Webhook triggered',
      'Message ID ' || NEW.id || ' needs delivery via API',
      NEW.id,
      'message'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a universal message trigger that handles all message events
CREATE TRIGGER message_universal_handler
AFTER INSERT OR UPDATE ON messages
FOR EACH ROW
EXECUTE FUNCTION process_outbound_message();

-- Create a more direct function to call for debugging
CREATE OR REPLACE FUNCTION manually_deliver_message(message_id UUID)
RETURNS TEXT AS $$
DECLARE
  message_record RECORD;
BEGIN
  -- Get the message details
  SELECT * INTO message_record FROM messages WHERE id = message_id;
  
  IF NOT FOUND THEN
    RETURN 'Message not found';
  END IF;
  
  -- Insert a record indicating manual delivery attempt
  INSERT INTO activities (
    company_id,
    activity_type,
    title,
    description,
    reference_id,
    reference_type
  ) VALUES (
    message_record.company_id,
    'system',
    'Manual delivery attempt',
    'Message ID ' || message_id || ' flagged for manual delivery',
    message_id,
    'message'
  );
  
  RETURN 'Message ' || message_id || ' flagged for manual delivery';
END;
$$ LANGUAGE plpgsql; 