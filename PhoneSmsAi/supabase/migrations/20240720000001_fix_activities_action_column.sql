-- Migration: Fix the missing 'action' column in activities table
-- This migration addresses the error: "column "action" of relation "activities" does not exist"

-- First, check if the action column exists
DO $$ 
BEGIN
  -- Check if the 'action' column exists in the activities table
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'activities' 
    AND column_name = 'action'
  ) THEN
    -- Add the missing action column if it doesn't exist
    ALTER TABLE activities ADD COLUMN action TEXT;
    
    -- Set default value for existing rows (using activity_type as a reasonable default)
    UPDATE activities 
    SET action = 
      CASE 
        WHEN activity_type LIKE '%message%' THEN 'send'
        WHEN activity_type LIKE '%client%' THEN 'create'
        WHEN activity_type LIKE '%generator%' THEN 'run'
        ELSE 'perform'
      END
    WHERE action IS NULL;
    
    -- Make the column NOT NULL after populating it
    ALTER TABLE activities ALTER COLUMN action SET NOT NULL;
    
    RAISE NOTICE 'Added missing action column to activities table';
  ELSE
    RAISE NOTICE 'Action column already exists in activities table';
  END IF;
END $$;

-- Update the send_message_with_activity function if it exists
DO $$
BEGIN
  -- Only update the function if it exists
  IF EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'send_message_with_activity'
  ) THEN
    -- Drop existing function with any parameter signature (to avoid parameter mismatch errors)
    DROP FUNCTION IF EXISTS send_message_with_activity(uuid, uuid, uuid, text, text, text, text, text, uuid, text);
    
    -- Create or update the function with proper action column support
    CREATE OR REPLACE FUNCTION send_message_with_activity(
      p_company_id uuid,
      p_client_id uuid,
      p_user_id uuid, -- Can be NULL if sent by system/AI
      p_content text,
      p_direction text,
      p_activity_type text,
      p_activity_title text,
      p_activity_description text,
      p_reference_id uuid default null,
      p_reference_type text default null
    )
    RETURNS uuid
    LANGUAGE plpgsql
    SECURITY DEFINER
    AS $func$
    DECLARE
      v_message_id uuid;
      v_conversation_id uuid;
      v_activity_id uuid;
      v_direction text;
      v_action text;
    BEGIN
      -- Set direction from parameter
      v_direction := p_direction;
      
      -- Determine action based on direction
      v_action := CASE 
        WHEN v_direction = 'outbound' THEN 'send'
        WHEN v_direction = 'inbound' THEN 'receive'
        ELSE 'process'
      END;

      -- 1. Find or create conversation_id (only if conversations table exists)
      IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'conversations') THEN
        SELECT id INTO v_conversation_id
        FROM conversations
        WHERE company_id = p_company_id AND client_id = p_client_id;

        IF v_conversation_id IS NULL THEN
          INSERT INTO conversations (company_id, client_id)
          VALUES (p_company_id, p_client_id)
          RETURNING id INTO v_conversation_id;
        END IF;
      END IF;

      -- 2. Insert the message - adapt column names based on schema
      IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'content') THEN
        -- New schema (uses content)
        INSERT INTO messages (company_id, client_id, user_id, content, direction, conversation_id)
        VALUES (p_company_id, p_client_id, p_user_id, p_content, v_direction, v_conversation_id)
        RETURNING id INTO v_message_id;
      ELSE 
        -- Old schema (uses body)
        INSERT INTO messages (company_id, client_id, user_id, body, direction)
        VALUES (p_company_id, p_client_id, p_user_id, p_content, v_direction)
        RETURNING id INTO v_message_id;
      END IF;

      -- 3. Check if activities table has client_id column
      IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'activities' AND column_name = 'client_id') THEN
        -- New schema with client_id
        INSERT INTO activities (
          company_id, 
          user_id, 
          client_id, 
          activity_type, 
          action, -- Added this column
          title, 
          description, 
          reference_id, 
          reference_type
        )
        VALUES (
          p_company_id, 
          p_user_id,
          p_client_id,
          p_activity_type,
          v_action, -- Set action based on direction
          p_activity_title, 
          p_activity_description,
          v_message_id,
          'message'
        )
        RETURNING id INTO v_activity_id;
      ELSE
        -- Old schema without client_id
        INSERT INTO activities (
          company_id, 
          user_id, 
          activity_type, 
          action, -- Added this column
          title, 
          description, 
          reference_id, 
          reference_type
        )
        VALUES (
          p_company_id, 
          p_user_id,
          p_activity_type,
          v_action, -- Set action based on direction
          p_activity_title, 
          p_activity_description,
          v_message_id,
          'message'
        )
        RETURNING id INTO v_activity_id;
      END IF;

      RETURN v_message_id;
    END;
    $func$;
    
    RAISE NOTICE 'Updated send_message_with_activity function to include action column';
  ELSE
    RAISE NOTICE 'Function send_message_with_activity does not exist, no update needed';
  END IF;
END $$;

-- Fix any other stored procedures that might be missing the action column
-- Look for all functions that insert into activities without specifying action
DO $$
DECLARE
  proc_name text;
  proc_source text;
  needs_fixing boolean;
BEGIN
  -- Check if we can even access procedure sources (requires certain permissions)
  BEGIN
    FOR proc_name, proc_source IN
      SELECT routine_name, pg_get_functiondef(p.oid)
      FROM pg_proc p
      JOIN pg_namespace n ON p.pronamespace = n.oid
      WHERE n.nspname = 'public'
      AND p.prosrc ILIKE '%INSERT INTO activities%'
      LIMIT 100  -- Add limit to prevent excessive processing
    LOOP
      -- Check if the function inserts into activities without specifying the action column
      needs_fixing := proc_source ILIKE '%INSERT INTO activities%(%' 
                    AND proc_source NOT ILIKE '%INSERT INTO activities%(%.action%'
                    AND proc_source NOT ILIKE '%INSERT INTO activities%(%action,%';
      
      IF needs_fixing THEN
        RAISE NOTICE 'Function % might need fixing to include action column', proc_name;
      END IF;
    END LOOP;
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'Insufficient permissions to access function definitions';
  WHEN undefined_function THEN 
    RAISE NOTICE 'Function pg_get_functiondef not available in this PostgreSQL version';
  WHEN OTHERS THEN
    -- Catch any other errors but don't fail the migration
    RAISE NOTICE 'Could not check functions that might need updating: %', SQLERRM;
  END;
END $$; 