

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_net" WITH SCHEMA "public";






CREATE EXTENSION IF NOT EXISTS "pgsodium";






CREATE SCHEMA IF NOT EXISTS "private";


ALTER SCHEMA "private" OWNER TO "postgres";


CREATE EXTENSION IF NOT EXISTS "http" WITH SCHEMA "public";






CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgjwt" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "vector" WITH SCHEMA "public";






CREATE TYPE "public"."message_direction" AS ENUM (
    'inbound',
    'outbound'
);


ALTER TYPE "public"."message_direction" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."accept_company_invitation"("invitation_token" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    v_invitation company_invitations;
    v_user_id UUID;
    v_user_email TEXT;
    v_result JSONB;
BEGIN
    -- Get the current user
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Authentication required'
        );
    END IF;
    
    -- Get user email
    SELECT email INTO v_user_email
    FROM auth.users
    WHERE id = v_user_id;
    
    -- Find the invitation
    SELECT * INTO v_invitation
    FROM company_invitations
    WHERE token = invitation_token
    AND status = 'pending';
    
    -- Check if invitation exists
    IF v_invitation.id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Invalid or expired invitation'
        );
    END IF;
    
    -- Check if invitation has expired
    IF v_invitation.expires_at < NOW() THEN
        UPDATE company_invitations
        SET status = 'expired'
        WHERE id = v_invitation.id;
        
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Invitation has expired'
        );
    END IF;
    
    -- Check if the email matches (optional but recommended security check)
    IF v_invitation.email != v_user_email AND v_invitation.email IS NOT NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'This invitation was sent to a different email address'
        );
    END IF;
    
    -- Check if user is already a member
    IF EXISTS (
        SELECT 1 FROM company_members
        WHERE company_id = v_invitation.company_id
        AND user_id = v_user_id
    ) THEN
        -- Update invitation status
        UPDATE company_invitations
        SET 
            status = 'accepted',
            accepted_at = NOW(),
            accepted_by = v_user_id
        WHERE id = v_invitation.id;
        
        RETURN jsonb_build_object(
            'success', true,
            'message', 'You are already a member of this company',
            'company_id', v_invitation.company_id
        );
    END IF;
    
    -- Add user to company_members
    INSERT INTO company_members (
        company_id,
        user_id,
        role
    ) VALUES (
        v_invitation.company_id,
        v_user_id,
        v_invitation.role
    );
    
    -- Update invitation status
    UPDATE company_invitations
    SET 
        status = 'accepted',
        accepted_at = NOW(),
        accepted_by = v_user_id
    WHERE id = v_invitation.id;
    
    RETURN jsonb_build_object(
        'success', true,
        'message', 'Successfully joined company',
        'company_id', v_invitation.company_id,
        'role', v_invitation.role
    );
END;
$$;


ALTER FUNCTION "public"."accept_company_invitation"("invitation_token" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."accept_company_invitation"("p_invitation_id" "uuid", "p_token" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_user_id UUID;
  v_company_id UUID;
  v_role TEXT;
  v_email TEXT;
  v_result JSONB;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be logged in to accept an invitation';
  END IF;
  
  -- Check if invitation exists and is valid
  SELECT 
    company_id, 
    role,
    email
  INTO 
    v_company_id, 
    v_role,
    v_email
  FROM company_invitations
  WHERE id = p_invitation_id
  AND token = p_token
  AND expires_at > NOW()
  AND status = 'pending';
  
  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired invitation';
  END IF;
  
  -- Verify the user email matches the invitation
  DECLARE
    v_user_email TEXT;
  BEGIN
    v_user_email := get_user_email_by_id(v_user_id);
    
    -- Only check if the invitation has an email specified
    IF v_email IS NOT NULL AND v_email != '' AND v_email != v_user_email THEN
      RAISE EXCEPTION 'This invitation is for a different email address: %', v_email;
    END IF;
  END;
  
  -- Check if the user is already a member of this company
  IF EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = v_company_id
    AND user_id = v_user_id
  ) THEN
    -- Update membership if role is different
    UPDATE company_members
    SET role = v_role
    WHERE company_id = v_company_id
    AND user_id = v_user_id
    AND role != v_role;
    
    -- Mark invitation as accepted
    UPDATE company_invitations
    SET 
      status = 'accepted',
      updated_at = NOW()
    WHERE id = p_invitation_id;
    
    SELECT jsonb_build_object(
      'success', true,
      'message', 'You were already a member of this company. Your role has been updated.',
      'company_id', v_company_id,
      'role', v_role
    ) INTO v_result;
  ELSE
    -- Add user to company members
    INSERT INTO company_members (
      company_id,
      user_id,
      role
    ) VALUES (
      v_company_id,
      v_user_id,
      v_role
    );
    
    -- Mark invitation as accepted
    UPDATE company_invitations
    SET 
      status = 'accepted',
      updated_at = NOW()
    WHERE id = p_invitation_id;
    
    SELECT jsonb_build_object(
      'success', true,
      'message', 'Invitation accepted. You are now a member of this company.',
      'company_id', v_company_id,
      'role', v_role
    ) INTO v_result;
  END IF;
  
  RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."accept_company_invitation"("p_invitation_id" "uuid", "p_token" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."add_column_if_not_exists"("p_table_name" "text", "p_column_name" "text", "p_column_type" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  IF NOT check_column_exists(p_table_name, p_column_name) THEN
    EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS %I %s', 
                  p_table_name, p_column_name, p_column_type);
  END IF;
END;
$$;


ALTER FUNCTION "public"."add_column_if_not_exists"("p_table_name" "text", "p_column_name" "text", "p_column_type" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."api_send_message"("p_body" "text", "p_client_id" "uuid", "p_company_id" "uuid" DEFAULT NULL::"uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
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
$$;


ALTER FUNCTION "public"."api_send_message"("p_body" "text", "p_client_id" "uuid", "p_company_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."associate_messages_with_client"("client_id_param" "uuid") RETURNS integer
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  client_record RECORD;
  updated_count INTEGER := 0;
  count1 INTEGER := 0;
  count2 INTEGER := 0;
  count3 INTEGER := 0;
  count4 INTEGER := 0;
BEGIN
  -- Get the client record
  SELECT * INTO client_record FROM clients WHERE id = client_id_param;
  
  IF client_record IS NULL THEN
    RAISE EXCEPTION 'Client with ID % not found', client_id_param;
  END IF;
  
  -- Update outbound messages where the client is the recipient
  WITH updated AS (
    UPDATE messages
    SET client_id = client_record.id
    WHERE 
      company_id = client_record.company_id AND
      client_id IS NULL AND
      direction = 'outbound' AND
      to_number = client_record.phone
    RETURNING id
  )
  SELECT COUNT(*) INTO count1 FROM updated;
  
  -- Update inbound messages where the client is the sender
  WITH updated AS (
    UPDATE messages
    SET client_id = client_record.id
    WHERE 
      company_id = client_record.company_id AND
      client_id IS NULL AND
      direction = 'inbound' AND
      from_number = client_record.phone
    RETURNING id
  )
  SELECT COUNT(*) INTO count2 FROM updated;
  
  -- Also check for messages using metadata.from/to fields
  WITH updated AS (
    UPDATE messages
    SET client_id = client_record.id
    WHERE 
      company_id = client_record.company_id AND
      client_id IS NULL AND
      direction = 'inbound' AND
      metadata->'from' = to_jsonb(client_record.phone)
    RETURNING id
  )
  SELECT COUNT(*) INTO count3 FROM updated;
  
  WITH updated AS (
    UPDATE messages
    SET client_id = client_record.id
    WHERE 
      company_id = client_record.company_id AND
      client_id IS NULL AND
      direction = 'outbound' AND
      metadata->'to' = to_jsonb(client_record.phone)
    RETURNING id
  )
  SELECT COUNT(*) INTO count4 FROM updated;
  
  updated_count := count1 + count2 + count3 + count4;
  
  RETURN updated_count;
END;
$$;


ALTER FUNCTION "public"."associate_messages_with_client"("client_id_param" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."associate_messages_with_new_client"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  -- Update outbound messages where the client is the recipient
  UPDATE messages
  SET client_id = NEW.id
  WHERE 
    company_id = NEW.company_id AND
    client_id IS NULL AND
    direction = 'outbound' AND
    to_number = NEW.phone;
    
  -- Update inbound messages where the client is the sender
  UPDATE messages
  SET client_id = NEW.id
  WHERE 
    company_id = NEW.company_id AND
    client_id IS NULL AND
    direction = 'inbound' AND
    from_number = NEW.phone;
    
  -- Also check for messages using metadata.from/to fields
  UPDATE messages
  SET client_id = NEW.id
  WHERE 
    company_id = NEW.company_id AND
    client_id IS NULL AND
    direction = 'inbound' AND
    metadata->'from' = to_jsonb(NEW.phone);
    
  UPDATE messages
  SET client_id = NEW.id
  WHERE 
    company_id = NEW.company_id AND
    client_id IS NULL AND
    direction = 'outbound' AND
    metadata->'to' = to_jsonb(NEW.phone);
    
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."associate_messages_with_new_client"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."auto_add_company_owner"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    -- Insert directly, bypassing RLS
    INSERT INTO company_members (
        company_id,
        user_id,
        role
    ) VALUES (
        NEW.id,
        NEW.user_id,
        'owner'
    )
    ON CONFLICT (company_id, user_id) DO UPDATE
    SET role = 'owner';
    
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."auto_add_company_owner"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."auto_associate_message_with_client"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  found_client_id UUID;
  found_company_id UUID;
  phone_number TEXT;
BEGIN
  -- For messages with null client_id, try to find a matching client
  IF NEW.client_id IS NULL THEN
    -- For inbound messages, use from_number to find client
    -- For outbound messages, use to_number to find client
    phone_number := CASE 
      WHEN NEW.direction = 'inbound' THEN NEW.from_number
      ELSE NEW.to_number
    END;
    
    -- Find client with matching phone number in the same company
    SELECT id INTO found_client_id
    FROM clients
    WHERE phone = phone_number
    AND company_id = NEW.company_id
    AND status = 'active'
    LIMIT 1;
    
    -- If client found, associate message with client
    IF found_client_id IS NOT NULL THEN
      NEW.client_id := found_client_id;
    END IF;
  END IF;
  
  -- If company_id is missing but we have a to_number for outbound messages,
  -- try to find the correct company
  IF NEW.company_id IS NULL AND NEW.to_number IS NOT NULL AND NEW.direction = 'outbound' THEN
    -- For outbound messages without company, try to find company by from_number
    SELECT id INTO found_company_id
    FROM companies
    WHERE twilio_phone_number = NEW.from_number
    AND status = 'active'
    LIMIT 1;
    
    IF found_company_id IS NOT NULL THEN
      NEW.company_id := found_company_id;
    END IF;
  END IF;
  
  -- For inbound messages without company, try to find company by to_number
  IF NEW.company_id IS NULL AND NEW.to_number IS NOT NULL AND NEW.direction = 'inbound' THEN
    SELECT id INTO found_company_id
    FROM companies
    WHERE twilio_phone_number = NEW.to_number
    AND status = 'active'
    LIMIT 1;
    
    IF found_company_id IS NOT NULL THEN
      NEW.company_id := found_company_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."auto_associate_message_with_client"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."auto_associate_message_with_client_v2"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  found_client_id UUID;
  phone_to_match TEXT;
BEGIN
  -- If client_id is already set, no need to do anything
  IF NEW.client_id IS NOT NULL THEN
    RETURN NEW;
  END IF;
  
  -- Determine which phone number to use for matching based on direction
  IF NEW.direction = 'inbound' THEN
    phone_to_match := NEW.from_number;
  ELSE
    phone_to_match := NEW.to_number;
  END IF;
  
  -- Look for any client with this phone number in this company
  SELECT id INTO found_client_id
  FROM clients
  WHERE phone = phone_to_match
  AND company_id = NEW.company_id
  AND status = 'active'
  LIMIT 1;
  
  -- If we found a client, associate this message with them
  IF found_client_id IS NOT NULL THEN
    NEW.client_id := found_client_id;
  END IF;
  
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."auto_associate_message_with_client_v2"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cancel_company_invitation"("p_invitation_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_company_id UUID;
  v_user_id UUID;
  v_result BOOLEAN;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  -- First check if the invitation exists and get its company_id
  SELECT company_id INTO v_company_id
  FROM company_invitations
  WHERE id = p_invitation_id;
  
  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'Invitation not found';
  END IF;
  
  -- Check if current user has permission to cancel invitations
  IF NOT EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = v_company_id 
    AND user_id = v_user_id
    AND role IN ('owner', 'admin', 'manager')
  ) THEN
    RAISE EXCEPTION 'You do not have permission to cancel invitations for this company';
  END IF;
  
  -- Update the invitation status
  UPDATE company_invitations
  SET status = 'cancelled'
  WHERE id = p_invitation_id
  RETURNING TRUE INTO v_result;
  
  RETURN COALESCE(v_result, FALSE);
END;
$$;


ALTER FUNCTION "public"."cancel_company_invitation"("p_invitation_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."cancel_company_invitation"("p_invitation_id" "uuid") IS 'Securely cancels a company invitation with proper permission checks';



CREATE OR REPLACE FUNCTION "public"."check_column_exists"("p_table_name" "text", "p_column_name" "text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_exists BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = p_table_name
      AND column_name = p_column_name
  ) INTO v_exists;
  
  RETURN v_exists;
END;
$$;


ALTER FUNCTION "public"."check_column_exists"("p_table_name" "text", "p_column_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."check_company_member_permission"("p_user_id" "uuid", "p_company_id" "uuid", "p_allowed_roles" "text"[]) RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_role TEXT;
BEGIN
  -- Check if the user has any of the allowed roles in the company
  SELECT role INTO v_role
  FROM company_members
  WHERE user_id = p_user_id
  AND company_id = p_company_id;

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'User is not a member of this company';
  END IF;

  IF NOT v_role = ANY(p_allowed_roles) THEN
    RAISE EXCEPTION 'User does not have permission to perform this action';
  END IF;

  RETURN TRUE;
END;
$$;


ALTER FUNCTION "public"."check_company_member_permission"("p_user_id" "uuid", "p_company_id" "uuid", "p_allowed_roles" "text"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."check_for_invitations"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_user_email TEXT;
  v_pending_count INTEGER;
  v_result JSONB;
BEGIN
  -- Get current user's email
  v_user_email := get_user_email_by_id(auth.uid());
  
  IF v_user_email IS NULL THEN
    RETURN jsonb_build_object('has_invitations', false);
  END IF;
  
  -- Count pending invitations
  SELECT COUNT(*)
  INTO v_pending_count
  FROM company_invitations
  WHERE email = v_user_email
  AND status = 'pending'
  AND expires_at > NOW();
  
  SELECT jsonb_build_object(
    'has_invitations', v_pending_count > 0,
    'count', v_pending_count
  ) INTO v_result;
  
  RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."check_for_invitations"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_activity"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO activities (
      company_id,
      activity_type,
      title,
      reference_id,
      reference_type
    ) VALUES (
      NEW.company_id,
      TG_ARGV[0],
      CASE
        WHEN TG_ARGV[0] = 'message' THEN 'New message sent'
        WHEN TG_ARGV[0] = 'client' THEN 'New client added: ' || NEW.name
        WHEN TG_ARGV[0] = 'generator' THEN 'Created generator: ' || NEW.name
        ELSE 'New ' || TG_ARGV[0]
      END,
      NEW.id,
      TG_ARGV[0]
    );
  END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."create_activity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_activity_from_client"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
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
$$;


ALTER FUNCTION "public"."create_activity_from_client"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_activity_from_generator"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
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
$$;


ALTER FUNCTION "public"."create_activity_from_generator"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_company_with_membership"("p_name" "text", "p_status" "text" DEFAULT 'active'::"text", "p_metrics" "jsonb" DEFAULT '{"clientCount": 0, "messageCount": 0, "generatorCount": 0}'::"jsonb", "p_settings" "jsonb" DEFAULT '{}'::"jsonb", "p_phone" "text" DEFAULT NULL::"text", "p_address" "text" DEFAULT NULL::"text", "p_city" "text" DEFAULT NULL::"text", "p_country" "text" DEFAULT NULL::"text", "p_business_hours" "text" DEFAULT NULL::"text", "p_twilio_phone_number" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
  DECLARE
    v_user_id UUID;
    v_company_id UUID;
    v_sql TEXT;
    v_columns TEXT;
    v_values TEXT;
  BEGIN
    -- Get current user ID
    v_user_id := auth.uid();
    
    -- Create base SQL for essential fields we know exist
    v_columns := 'name, user_id, owner_id, status, metrics, settings';
    v_values := quote_literal(p_name) || ', ' || 
                quote_literal(v_user_id) || ', ' || 
                quote_literal(v_user_id) || ', ' || 
                quote_literal(p_status) || ', ' || 
                quote_literal(p_metrics) || ', ' || 
                quote_literal(p_settings);
    
    -- Add optional fields only if they exist in the table
    -- Phone
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'phone'
    ) THEN
      v_columns := v_columns || ', phone';
      v_values := v_values || ', ' || COALESCE(quote_literal(p_phone), 'NULL');
    END IF;
    
    -- Address
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'address'
    ) THEN
      v_columns := v_columns || ', address';
      v_values := v_values || ', ' || COALESCE(quote_literal(p_address), 'NULL');
    END IF;
    
    -- City
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'city'
    ) THEN
      v_columns := v_columns || ', city';
      v_values := v_values || ', ' || COALESCE(quote_literal(p_city), 'NULL');
    END IF;
    
    -- Country
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'country'
    ) THEN
      v_columns := v_columns || ', country';
      v_values := v_values || ', ' || COALESCE(quote_literal(p_country), 'NULL');
    END IF;
    
    -- Business hours
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'business_hours'
    ) THEN
      v_columns := v_columns || ', business_hours';
      v_values := v_values || ', ' || COALESCE(quote_literal(p_business_hours), 'NULL');
    END IF;
    
    -- Twilio phone number
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'twilio_phone_number'
    ) THEN
      v_columns := v_columns || ', twilio_phone_number';
      v_values := v_values || ', ' || COALESCE(quote_literal(p_twilio_phone_number), 'NULL');
    END IF;
    
    -- Build the final dynamic SQL
    v_sql := 'INSERT INTO companies(' || v_columns || ') VALUES (' || v_values || ') RETURNING id';
    
    -- Execute the dynamic SQL
    EXECUTE v_sql INTO v_company_id;
    
    -- Create membership
    BEGIN
      -- First try to use the safe function if it exists
      PERFORM safe_create_company_membership(v_company_id, v_user_id, 'owner');
    EXCEPTION 
      WHEN undefined_function THEN
        -- If the function doesn't exist, insert directly
        INSERT INTO company_members(company_id, user_id, role)
        VALUES (v_company_id, v_user_id, 'owner')
        ON CONFLICT (company_id, user_id) DO NOTHING;
    END;
    
    RETURN v_company_id;
  END;
  $$;


ALTER FUNCTION "public"."create_company_with_membership"("p_name" "text", "p_status" "text", "p_metrics" "jsonb", "p_settings" "jsonb", "p_phone" "text", "p_address" "text", "p_city" "text", "p_country" "text", "p_business_hours" "text", "p_twilio_phone_number" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_default_company_settings"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  INSERT INTO company_settings (company_id)
  VALUES (NEW.id)
  ON CONFLICT (company_id) DO NOTHING;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."create_default_company_settings"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_company_user_and_owner"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    -- Set the user_id to the current user
    NEW.user_id := auth.uid();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."ensure_company_user_and_owner"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_company_user_id"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    -- Always set the user_id to the current authenticated user
    NEW.user_id := auth.uid();
    
    -- Initialize verification as pending
    NEW.verification_status := 'pending';
    
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."ensure_company_user_id"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."companies" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "name" "text" NOT NULL,
    "phone" "text",
    "address" "text",
    "business_hours" "text",
    "owner_id" "uuid" NOT NULL,
    "subscription_tier" "text" DEFAULT 'free'::"text",
    "settings" "jsonb" DEFAULT '{}'::"jsonb",
    "user_id" "uuid",
    "status" "text" DEFAULT 'active'::"text",
    "archived_at" timestamp with time zone,
    "archived_reason" "text",
    "metrics" "jsonb" DEFAULT '{"clientCount": 0, "messageCount": 0, "generatorCount": 0}'::"jsonb",
    "knowledge" "jsonb" DEFAULT '{}'::"jsonb",
    "email" "text",
    "service_areas" "text"[] DEFAULT '{}'::"text"[],
    "total_unread_count" integer DEFAULT 0,
    "twilio_phone_number" "text",
    "city" "text",
    "country" "text" DEFAULT 'US'::"text",
    "verified" boolean DEFAULT false,
    "verification_status" "text" DEFAULT 'pending'::"text",
    "verification_details" "jsonb" DEFAULT '{}'::"jsonb",
    CONSTRAINT "check_twilio_phone_number_format" CHECK ((("twilio_phone_number" IS NULL) OR ("twilio_phone_number" ~ '^\+[1-9]\d{1,14}$'::"text"))),
    CONSTRAINT "companies_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'archived'::"text"]))),
    CONSTRAINT "companies_verification_status_check" CHECK (("verification_status" = ANY (ARRAY['pending'::"text", 'verified'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."companies" OWNER TO "postgres";


COMMENT ON COLUMN "public"."companies"."twilio_phone_number" IS 'The Twilio phone number associated with this company in E.164 format (e.g., +12125551234)';



COMMENT ON COLUMN "public"."companies"."city" IS 'The city where the company is located';



COMMENT ON COLUMN "public"."companies"."country" IS 'The country where the company is located (ISO country code)';



CREATE OR REPLACE FUNCTION "public"."find_active_companies"() RETURNS SETOF "public"."companies"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT * FROM companies 
  WHERE status = 'active'
  ORDER BY created_at DESC;
$$;


ALTER FUNCTION "public"."find_active_companies"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."find_client_by_phone_number"("phone_number" "text", "company_id_param" "uuid") RETURNS TABLE("id" "uuid", "name" "text", "phone" "text", "company_id" "uuid")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  RETURN QUERY
  SELECT c.id, c.name, c.phone, c.company_id
  FROM clients c
  WHERE c.phone = phone_number
  AND c.company_id = company_id_param
  AND c.status = 'active'
  LIMIT 1;
END;
$$;


ALTER FUNCTION "public"."find_client_by_phone_number"("phone_number" "text", "company_id_param" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."find_company_by_id"("company_id_param" "uuid") RETURNS SETOF "public"."companies"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT * FROM companies WHERE id = company_id_param;
$$;


ALTER FUNCTION "public"."find_company_by_id"("company_id_param" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."find_company_by_id"("company_id_param" "uuid") IS 'Helper function to find companies by ID, bypassing RLS for service role use in webhooks';



CREATE OR REPLACE FUNCTION "public"."find_company_by_phone"("phone_number_param" "text") RETURNS SETOF "public"."companies"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT * FROM companies 
  WHERE twilio_phone_number = phone_number_param
  AND status = 'active'
  ORDER BY created_at DESC;
$$;


ALTER FUNCTION "public"."find_company_by_phone"("phone_number_param" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."find_company_by_twilio_number"("twilio_number" "text") RETURNS TABLE("id" "uuid", "name" "text", "twilio_phone_number" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  RETURN QUERY
  SELECT c.id, c.name, c.twilio_phone_number
  FROM companies c
  WHERE c.twilio_phone_number = twilio_number
  AND c.status = 'active'
  LIMIT 1;
END;
$$;


ALTER FUNCTION "public"."find_company_by_twilio_number"("twilio_number" "text") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."call_logs" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "call_sid" "text" NOT NULL,
    "from_number" "text" NOT NULL,
    "to_number" "text" NOT NULL,
    "user_id" "uuid",
    "company_id" "uuid",
    "status" "text" NOT NULL,
    "duration" integer,
    "recording_url" "text",
    "recording_sid" "text",
    "source" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "ended_by_user" "uuid",
    "notes" "text",
    "direction" "text",
    "ended_at" timestamp with time zone,
    "answered_at" timestamp with time zone,
    CONSTRAINT "call_logs_direction_check" CHECK (("direction" = ANY (ARRAY['inbound'::"text", 'outbound'::"text"]))),
    CONSTRAINT "call_logs_status_check" CHECK (("status" = ANY (ARRAY['initiated'::"text", 'ringing'::"text", 'in-progress'::"text", 'completed'::"text", 'busy'::"text", 'failed'::"text", 'no-answer'::"text", 'canceled'::"text"])))
);


ALTER TABLE "public"."call_logs" OWNER TO "postgres";


COMMENT ON TABLE "public"."call_logs" IS 'Logs of voice calls made through the application';



COMMENT ON COLUMN "public"."call_logs"."call_sid" IS 'The Twilio Call SID';



COMMENT ON COLUMN "public"."call_logs"."status" IS 'The status of the call (initiated, ringing, in-progress, completed, etc.)';



COMMENT ON COLUMN "public"."call_logs"."duration" IS 'The duration of the call in seconds';



COMMENT ON COLUMN "public"."call_logs"."recording_url" IS 'URL to the call recording if available';



COMMENT ON COLUMN "public"."call_logs"."source" IS 'The source of the call (app, client, etc.)';



COMMENT ON COLUMN "public"."call_logs"."direction" IS 'The direction of the call (inbound or outbound)';



COMMENT ON COLUMN "public"."call_logs"."ended_at" IS 'When the call ended';



COMMENT ON COLUMN "public"."call_logs"."answered_at" IS 'When the call was answered';



CREATE OR REPLACE FUNCTION "public"."find_incoming_calls"("user_id_param" "uuid") RETURNS SETOF "public"."call_logs"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT *
  FROM call_logs
  WHERE 
    user_id = user_id_param AND
    status = 'ringing' AND
    direction = 'inbound'
  ORDER BY created_at DESC
  LIMIT 5;
$$;


ALTER FUNCTION "public"."find_incoming_calls"("user_id_param" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."find_messages_by_phone"("phone_param" "text", "company_id_param" "uuid", "limit_param" integer DEFAULT 100) RETURNS TABLE("id" "uuid", "body" "text", "client_id" "uuid", "company_id" "uuid", "direction" "text", "from_number" "text", "to_number" "text", "created_at" timestamp with time zone, "status" "text", "message_id" "text", "read_at" timestamp with time zone, "metadata" "jsonb", "error" "text", "retry_count" integer, "is_ai_response" boolean, "needs_human" boolean)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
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
$$;


ALTER FUNCTION "public"."find_messages_by_phone"("phone_param" "text", "company_id_param" "uuid", "limit_param" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."find_unassociated_messages"() RETURNS TABLE("id" "uuid", "from_number" "text", "to_number" "text", "company_id" "uuid", "direction" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  RETURN QUERY
  SELECT m.id, m.from_number, m.to_number, m.company_id, m.direction
  FROM messages m
  WHERE m.client_id IS NULL
  AND (m.from_number IS NOT NULL OR m.to_number IS NOT NULL)
  ORDER BY m.created_at DESC;
END;
$$;


ALTER FUNCTION "public"."find_unassociated_messages"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."fix_existing_companies"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    company_rec RECORD;
BEGIN
    -- For each company
    FOR company_rec IN SELECT * FROM companies
    LOOP
        -- Ensure company has at least one owner in company_members
        IF NOT EXISTS (
            SELECT 1 FROM company_members 
            WHERE company_id = company_rec.id 
            AND role = 'owner'
        ) THEN
            -- Add the company's user_id as owner if set
            IF company_rec.user_id IS NOT NULL THEN
                INSERT INTO company_members (
                    company_id,
                    user_id,
                    role
                ) VALUES (
                    company_rec.id,
                    company_rec.user_id,
                    'owner'
                )
                ON CONFLICT (company_id, user_id) DO UPDATE
                SET role = 'owner';
            END IF;
        END IF;
    END LOOP;
END;
$$;


ALTER FUNCTION "public"."fix_existing_companies"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."format_invitation_email_data"("p_invitation_id" "uuid", "p_token" "text", "p_company_name" "text", "p_inviter_email" "text", "p_role" "text" DEFAULT 'member'::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_invitation_link TEXT;
  v_result JSONB;
BEGIN
  -- Generate proper invitation link with updated URL (removed www)
  v_invitation_link := 'https://clientcomm.app/invite/' || p_invitation_id::TEXT || '/' || p_token::TEXT;
  
  -- Format the data as JSON
  v_result := jsonb_build_object(
    'invitation_link', v_invitation_link,
    'company_name', p_company_name,
    'inviter_email', p_inviter_email,
    'role', p_role
  );
  
  RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."format_invitation_email_data"("p_invitation_id" "uuid", "p_token" "text", "p_company_name" "text", "p_inviter_email" "text", "p_role" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."generate_invitation_link"("invitation_id" "uuid") RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_token TEXT;
BEGIN
  -- Get the invitation token
  SELECT token INTO v_token
  FROM company_invitations
  WHERE id = invitation_id;
  
  IF v_token IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Return a link format that matches what the frontend expects with updated URL
  RETURN 'https://clientcomm.app/invite/' || invitation_id::TEXT || '/' || v_token;
END;
$$;


ALTER FUNCTION "public"."generate_invitation_link"("invitation_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."generate_invitation_token"() RETURNS "text"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    token TEXT;
    taken BOOLEAN;
BEGIN
    LOOP
        -- Generate a random token (32 characters)
        token := encode(gen_random_bytes(16), 'hex');
        
        -- Check if token already exists
        SELECT EXISTS (
            SELECT 1 FROM company_invitations 
            WHERE company_invitations.token = token
        ) INTO taken;
        
        -- Exit loop if token is unique
        EXIT WHEN NOT taken;
    END LOOP;
    
    RETURN token;
END;
$$;


ALTER FUNCTION "public"."generate_invitation_token"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_company_invitation"("p_invitation_id" "uuid", "p_token" "text") RETURNS TABLE("id" "uuid", "company_id" "uuid", "company_name" "text", "inviter_email" "text", "role" "text", "email" "text", "created_at" timestamp with time zone, "expires_at" timestamp with time zone, "message" "text", "valid" boolean)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ci.id,
    ci.company_id,
    c.name AS company_name,
    u.email AS inviter_email,
    ci.role,
    ci.email,
    ci.created_at,
    ci.expires_at,
    ci.message,
    (ci.token = p_token AND ci.status = 'pending' AND ci.expires_at > NOW()) AS valid
  FROM 
    company_invitations ci
    JOIN companies c ON ci.company_id = c.id
    LEFT JOIN auth.users u ON ci.inviter_id = u.id
  WHERE 
    ci.id = p_invitation_id;
END;
$$;


ALTER FUNCTION "public"."get_company_invitation"("p_invitation_id" "uuid", "p_token" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_company_invitations"("p_company_id" "uuid") RETURNS SETOF "json"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_invitation RECORD;
  v_inviter_email TEXT;
  v_invitation_link TEXT;
  v_result JSON;
BEGIN
  -- Check if user has permission to see invitations
  IF NOT EXISTS (
    SELECT 1 FROM company_members
    WHERE company_id = p_company_id
    AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'You do not have permission to view invitations for this company';
  END IF;
  
  -- Get all pending invitations
  FOR v_invitation IN 
    SELECT * FROM company_invitations
    WHERE company_id = p_company_id AND status = 'pending'
  LOOP
    -- Get inviter email safely
    v_inviter_email := get_user_email_by_id(v_invitation.inviter_id);
    
    -- Generate invitation link using the function
    v_invitation_link := generate_invitation_link(v_invitation.id);
    
    -- Build result object
    v_result := json_build_object(
      'id', v_invitation.id,
      'email', v_invitation.email,
      'role', v_invitation.role,
      'name', v_invitation.name,
      'inviter_email', v_inviter_email,
      'status', v_invitation.status,
      'created_at', v_invitation.created_at,
      'expires_at', v_invitation.expires_at,
      'message', v_invitation.message,
      'invitation_link', v_invitation_link
    );
    
    RETURN NEXT v_result;
  END LOOP;
  
  RETURN;
END;
$$;


ALTER FUNCTION "public"."get_company_invitations"("p_company_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_company_unread_count"("company_id" "uuid") RETURNS TABLE("count" bigint)
    LANGUAGE "sql"
    AS $_$
  SELECT COUNT(*)
  FROM messages
  WHERE company_id = $1
  AND direction = 'inbound'
  AND read_at IS NULL;
$_$;


ALTER FUNCTION "public"."get_company_unread_count"("company_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_invitation_by_token"("p_invitation_id" "uuid", "p_token" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_invitation JSONB;
BEGIN
  -- Get the invitation details
  SELECT jsonb_build_object(
    'id', id,
    'token', token,
    'company_id', company_id,
    'company_name', (SELECT name FROM companies WHERE id = company_id),
    'email', email,
    'role', role,
    'inviter_email', (SELECT get_user_email_by_id(inviter_id)),
    'status', status,
    'message', message,
    'created_at', created_at,
    'expires_at', expires_at
  ) INTO v_invitation
  FROM company_invitations
  WHERE id = p_invitation_id
  AND token = p_token
  AND expires_at > NOW()
  AND status = 'pending';
  
  RETURN v_invitation;
END;
$$;


ALTER FUNCTION "public"."get_invitation_by_token"("p_invitation_id" "uuid", "p_token" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_invitation_details"("p_invitation_id" "uuid") RETURNS "json"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_invitation RECORD;
  v_inviter_email TEXT;
  v_company_name TEXT;
  v_result JSON;
BEGIN
  -- Get the invitation
  SELECT * INTO v_invitation
  FROM company_invitations
  WHERE id = p_invitation_id;
  
  IF v_invitation IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Get inviter email safely
  v_inviter_email := get_user_email_by_id(v_invitation.inviter_id);
  
  -- Get company name
  SELECT name INTO v_company_name
  FROM companies
  WHERE id = v_invitation.company_id;
  
  -- Build the result
  v_result := json_build_object(
    'id', v_invitation.id,
    'email', v_invitation.email,
    'role', v_invitation.role,
    'company_id', v_invitation.company_id,
    'company_name', v_company_name,
    'inviter_id', v_invitation.inviter_id,
    'inviter_email', v_inviter_email,
    'status', v_invitation.status,
    'created_at', v_invitation.created_at,
    'expires_at', v_invitation.expires_at,
    'message', v_invitation.message
  );
  
  RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."get_invitation_details"("p_invitation_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_invitation_url"("p_invitation_id" "uuid", "p_base_url" "text" DEFAULT 'https://app.clientcomm.com/invite'::"text") RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_token TEXT;
BEGIN
  -- Get the token
  SELECT token INTO v_token
  FROM company_invitations
  WHERE id = p_invitation_id;
  
  IF v_token IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Build URL
  RETURN p_base_url || '/' || p_invitation_id || '?token=' || v_token;
END;
$$;


ALTER FUNCTION "public"."get_invitation_url"("p_invitation_id" "uuid", "p_base_url" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_invitations"() RETURNS "jsonb"[]
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_user_email TEXT;
  v_invitations JSONB[];
BEGIN
  -- Get current user's email
  v_user_email := get_user_email_by_id(auth.uid());
  
  IF v_user_email IS NULL THEN
    RAISE EXCEPTION 'Unable to determine your email address';
  END IF;
  
  -- Get all active invitations for this email
  SELECT array_agg(
    jsonb_build_object(
      'id', ci.id,
      'token', ci.token,
      'company_id', ci.company_id,
      'company_name', c.name,
      'role', ci.role,
      'inviter_email', get_user_email_by_id(ci.inviter_id),
      'created_at', ci.created_at,
      'expires_at', ci.expires_at,
      'message', ci.message
    )
  )
  INTO v_invitations
  FROM company_invitations ci
  JOIN companies c ON ci.company_id = c.id
  WHERE ci.email = v_user_email
  AND ci.status = 'pending'
  AND ci.expires_at > NOW();
  
  RETURN v_invitations;
END;
$$;


ALTER FUNCTION "public"."get_my_invitations"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_table_columns"("p_table_name" "text") RETURNS TABLE("column_name" "text", "data_type" "text", "is_nullable" boolean, "column_default" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.column_name::TEXT,
    c.data_type::TEXT,
    (c.is_nullable = 'YES')::BOOLEAN,
    c.column_default::TEXT
  FROM 
    information_schema.columns c
  WHERE 
    c.table_schema = 'public' 
    AND c.table_name = p_table_name
  ORDER BY 
    c.ordinal_position;
END;
$$;


ALTER FUNCTION "public"."get_table_columns"("p_table_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_email_by_id"("user_id" "uuid") RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_email TEXT;
BEGIN
  -- First try to get from auth.users
  SELECT email INTO v_email
  FROM auth.users
  WHERE id = user_id;
  
  RETURN v_email;
END;
$$;


ALTER FUNCTION "public"."get_user_email_by_id"("user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_emails"("user_ids" "uuid"[]) RETURNS SETOF "json"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth'
    AS $$
BEGIN
  RETURN QUERY
  SELECT json_build_object(
    'id', id,
    'email', email
  )
  FROM auth.users 
  WHERE id = ANY(user_ids)
  AND is_deleted = false;
END;
$$;


ALTER FUNCTION "public"."get_user_emails"("user_ids" "uuid"[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_user_emails"("user_ids" "uuid"[]) IS 'Securely fetch user emails by ID for authorized contexts';



CREATE OR REPLACE FUNCTION "public"."handle_new_invitation"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_company_name TEXT;
  v_inviter_email TEXT;
  v_invite_link TEXT;
  v_email_data JSONB;
BEGIN
  -- Get company name
  SELECT name INTO v_company_name FROM companies WHERE id = NEW.company_id;
  
  -- Get inviter email
  SELECT email INTO v_inviter_email FROM auth.users WHERE id = NEW.created_by;
  
  -- Generate invitation link with the updated URL (removed www)
  v_invite_link := 'https://clientcomm.app/invite/' || NEW.id || '/' || NEW.token;
  
  -- Format email data
  v_email_data := format_invitation_email_data(
    NEW.id,
    NEW.token,
    v_company_name,
    v_inviter_email,
    NEW.role
  );
  
  -- No need to actually send email here, just update the data format
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't prevent invitation creation
    RAISE WARNING 'Error in handle_new_invitation trigger: %', SQLERRM;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_new_invitation"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_webhook_message"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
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
$$;


ALTER FUNCTION "public"."handle_webhook_message"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_meeting_time_available"("p_company_id" "uuid", "p_meeting_time" timestamp with time zone, "p_duration" integer, "p_exclude_meeting_id" "uuid" DEFAULT NULL::"uuid") RETURNS boolean
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  meeting_end_time TIMESTAMPTZ;
  existing_meeting_count INTEGER;
  is_available BOOLEAN;
  meeting_day INTEGER;
  has_availability BOOLEAN;
BEGIN
  -- Calculate end time
  meeting_end_time := p_meeting_time + (p_duration || ' minutes')::INTERVAL;
  
  -- Check for overlapping meetings
  SELECT COUNT(*) INTO existing_meeting_count
  FROM meetings
  WHERE company_id = p_company_id
    AND status = 'scheduled'
    AND (id != p_exclude_meeting_id OR p_exclude_meeting_id IS NULL)
    AND (
      (meeting_time <= p_meeting_time AND meeting_time + (duration || ' minutes')::INTERVAL > p_meeting_time)
      OR
      (meeting_time < meeting_end_time AND meeting_time >= p_meeting_time)
    );
  
  -- Get day of week (0 = Sunday, 1 = Monday, etc.)
  meeting_day := EXTRACT(DOW FROM p_meeting_time);
  
  -- Check if there's availability for this day and time
  SELECT EXISTS (
    SELECT 1
    FROM availability
    WHERE company_id = p_company_id
      AND day_of_week = meeting_day
      AND start_time <= p_meeting_time::TIME
      AND end_time >= meeting_end_time::TIME
  ) INTO has_availability;
  
  -- Check if the date is marked as unavailable
  SELECT NOT EXISTS (
    SELECT 1
    FROM unavailable_dates
    WHERE company_id = p_company_id
      AND date = p_meeting_time::DATE
  ) AND has_availability AND existing_meeting_count = 0 INTO is_available;
  
  RETURN is_available;
END;
$$;


ALTER FUNCTION "public"."is_meeting_time_available"("p_company_id" "uuid", "p_meeting_time" timestamp with time zone, "p_duration" integer, "p_exclude_meeting_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."match_company_knowledge"("query_embedding" "public"."vector", "company_id" "uuid", "match_threshold" double precision, "match_count" integer) RETURNS TABLE("id" bigint, "chunk_text" "text", "similarity" double precision, "metadata" "jsonb")
    LANGUAGE "plpgsql"
    AS $$
begin
  return query
  select
    ke.id,
    ke.chunk_text,
    1 - (ke.embedding <=> query_embedding) as similarity,
    ke.metadata
  from company_knowledge_embeddings ke
  where ke.company_id = match_company_knowledge.company_id
  and 1 - (ke.embedding <=> query_embedding) > match_threshold
  order by ke.embedding <=> query_embedding
  limit match_count;
end;
$$;


ALTER FUNCTION "public"."match_company_knowledge"("query_embedding" "public"."vector", "company_id" "uuid", "match_threshold" double precision, "match_count" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."merge_duplicate_clients"() RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    phone_number text;
    primary_client_id uuid;
    duplicate_client record;
BEGIN
    -- Get all normalized phone numbers that have multiple clients
    FOR phone_number IN 
        SELECT normalized_phone 
        FROM clients 
        GROUP BY normalized_phone 
        HAVING COUNT(*) > 1
    LOOP
        -- Get the first non-Unknown client or the first client if all are Unknown
        SELECT id INTO primary_client_id 
        FROM clients 
        WHERE normalized_phone = phone_number 
        ORDER BY 
            CASE WHEN name LIKE 'Unknown%' THEN 1 ELSE 0 END,
            created_at 
        LIMIT 1;

        -- Update messages from duplicate clients
        FOR duplicate_client IN
            SELECT id
            FROM clients 
            WHERE normalized_phone = phone_number 
            AND id <> primary_client_id  -- Use <> for UUID comparison
        LOOP
            -- Move messages to primary client
            UPDATE messages 
            SET client_id = primary_client_id 
            WHERE client_id = duplicate_client.id;

            -- Delete duplicate client
            DELETE FROM clients WHERE id = duplicate_client.id;
        END LOOP;
    END LOOP;
END;
$$;


ALTER FUNCTION "public"."merge_duplicate_clients"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."normalize_phone_number"("phone" "text") RETURNS "text"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    -- Remove all non-digit characters
    phone := regexp_replace(phone, '\D', '', 'g');
    
    -- If the number starts with a country code, add the plus sign
    IF length(phone) >= 10 THEN
        -- Add + prefix if not present
        RETURN CASE 
            WHEN left(phone, 1) = '+' THEN phone
            ELSE '+' || phone
        END;
    END IF;
    
    RETURN NULL;
END;
$$;


ALTER FUNCTION "public"."normalize_phone_number"("phone" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."process_company_invitation"("p_invitation_id" "uuid", "p_token" "text", "p_action" "text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_company_id UUID;
  v_user_id UUID;
  v_role TEXT;
  v_email TEXT;
  v_valid BOOLEAN;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  -- Check if the invitation exists and token matches
  SELECT 
    ci.company_id, 
    ci.role,
    ci.email,
    (ci.token = p_token AND ci.status = 'pending' AND ci.expires_at > NOW())
  INTO 
    v_company_id, 
    v_role,
    v_email,
    v_valid
  FROM company_invitations ci
  WHERE ci.id = p_invitation_id;
  
  -- If invitation isn't valid, raise exception
  IF v_valid IS NOT TRUE THEN
    RAISE EXCEPTION 'Invalid or expired invitation';
  END IF;
  
  -- Check email matches current user (if we have the user id)
  IF v_user_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM auth.users
      WHERE id = v_user_id AND email = v_email
    ) THEN
      RAISE EXCEPTION 'This invitation is for a different email address';
    END IF;
  END IF;
  
  -- Process based on action
  IF p_action = 'accept' THEN
    -- Update invitation status - use accepted_by instead of user_id
    UPDATE company_invitations ci
    SET 
      status = 'accepted',
      accepted_at = NOW(),
      accepted_by = v_user_id, -- Correctly using accepted_by
      updated_at = NOW()
    WHERE ci.id = p_invitation_id;
    
    -- Create membership
    INSERT INTO company_members (company_id, user_id, role)
    VALUES (v_company_id, v_user_id, v_role)
    ON CONFLICT (company_id, user_id) 
    DO UPDATE SET role = v_role;
    
  ELSIF p_action = 'decline' THEN
    -- Update invitation status
    UPDATE company_invitations ci
    SET 
      status = 'declined',
      updated_at = NOW()
    WHERE ci.id = p_invitation_id;
  ELSE
    RAISE EXCEPTION 'Invalid action. Use "accept" or "decline"';
  END IF;
  
  RETURN v_company_id;
END;
$$;


ALTER FUNCTION "public"."process_company_invitation"("p_invitation_id" "uuid", "p_token" "text", "p_action" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."process_invitation_email"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_company_name TEXT;
  v_inviter_email TEXT;
  v_invite_link TEXT;
  v_subject TEXT;
  v_html_content TEXT;
  v_template_data RECORD;
BEGIN
  -- Only process new or updated pending invitations
  IF NEW.status = 'pending' THEN
    -- Get company name
    SELECT name INTO v_company_name
    FROM companies
    WHERE id = NEW.company_id;
    
    -- Get inviter email
    v_inviter_email := get_user_email_by_id(NEW.inviter_id);
    
    -- Generate invitation link
    v_invite_link := 'https://app.clientcomm.com/invite/' || NEW.id || '/' || NEW.token;
    
    -- Try to get email template
    BEGIN
      SELECT subject, html_content INTO v_template_data
      FROM email_templates
      WHERE template_id = 'invite-user';
      
      -- Replace template variables
      v_subject := v_template_data.subject;
      v_subject := REPLACE(v_subject, '{{company_name}}', v_company_name);
      
      v_html_content := v_template_data.html_content;
      v_html_content := REPLACE(v_html_content, '{{company_name}}', v_company_name);
      v_html_content := REPLACE(v_html_content, '{{inviter_email}}', v_inviter_email);
      v_html_content := REPLACE(v_html_content, '{{invite_link}}', v_invite_link);
    EXCEPTION
      WHEN OTHERS THEN
        -- Fallback to a simple email if template doesn't exist
        v_subject := 'You have been invited to ' || v_company_name || ' on ClientComm';
        v_html_content := '<h1>Company Invitation</h1>' ||
                        '<p>You have been invited to join ' || v_company_name || ' on ClientComm.</p>' ||
                        '<p>The invitation was sent by: ' || v_inviter_email || '</p>' ||
                        '<p>Click here to accept: <a href="' || v_invite_link || '">' || v_invite_link || '</a></p>';
    END;
    
    -- Send the email using the database function
    PERFORM send_email_via_db(
      NEW.email,
      v_subject,
      v_html_content,
      v_company_name,
      'noreply@clientcomm.com'
    );
  END IF;
  
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."process_invitation_email"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."refresh_all_unread_counts"() RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  client_rec RECORD;
BEGIN
  FOR client_rec IN SELECT id FROM clients
  LOOP
    PERFORM update_client_unread_count_manual(client_rec.id);
  END LOOP;
END;
$$;


ALTER FUNCTION "public"."refresh_all_unread_counts"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reject_company_invitation"("p_invitation_id" "uuid", "p_token" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_result JSONB;
BEGIN
  -- Check if invitation exists and is valid
  IF NOT EXISTS (
    SELECT 1
    FROM company_invitations
    WHERE id = p_invitation_id
    AND token = p_token
    AND expires_at > NOW()
    AND status = 'pending'
  ) THEN
    RAISE EXCEPTION 'Invalid or expired invitation';
  END IF;
  
  -- Mark invitation as rejected
  UPDATE company_invitations
  SET 
    status = 'rejected',
    updated_at = NOW()
  WHERE id = p_invitation_id
  AND token = p_token;
  
  SELECT jsonb_build_object(
    'success', true,
    'message', 'Invitation rejected.'
  ) INTO v_result;
  
  RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."reject_company_invitation"("p_invitation_id" "uuid", "p_token" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."repair_company_owners"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    company_rec RECORD;
BEGIN
    -- For each company
    FOR company_rec IN SELECT id, user_id FROM companies WHERE user_id IS NOT NULL
    LOOP
        -- Ensure owner exists in company_members
        INSERT INTO company_members (
            company_id,
            user_id,
            role
        ) VALUES (
            company_rec.id,
            company_rec.user_id,
            'owner'
        )
        ON CONFLICT (company_id, user_id) DO UPDATE
        SET role = 'owner';
    END LOOP;
END;
$$;


ALTER FUNCTION "public"."repair_company_owners"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."safe_create_company_membership"("p_company_id" "uuid", "p_user_id" "uuid", "p_role" "text" DEFAULT 'owner'::"text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
  DECLARE
    v_existing_id UUID;
    v_new_id UUID;
  BEGIN
    -- First check if this membership already exists
    SELECT id INTO v_existing_id
    FROM company_members
    WHERE company_id = p_company_id AND user_id = p_user_id;
    
    -- If it exists, just return the existing ID
    IF v_existing_id IS NOT NULL THEN
      RETURN v_existing_id;
    END IF;
    
    -- Otherwise, insert a new membership
    INSERT INTO company_members(company_id, user_id, role)
    VALUES (p_company_id, p_user_id, p_role)
    RETURNING id INTO v_new_id;
    
    RETURN v_new_id;
  END;
  $$;


ALTER FUNCTION "public"."safe_create_company_membership"("p_company_id" "uuid", "p_user_id" "uuid", "p_role" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."send_company_invitation"("p_company_id" "uuid", "p_email" "text", "p_role" "text" DEFAULT 'member'::"text", "p_message" "text" DEFAULT NULL::"text", "p_base_url" "text" DEFAULT 'https://clientcomm.app/invite'::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_company_name TEXT;
  v_user_id UUID;
  v_user_email TEXT;
  v_token TEXT;
  v_invitation_id UUID;
  v_invitation_token TEXT;
  v_invitation_data JSONB;
  v_invite_link TEXT;
BEGIN
  -- Get the current user ID
  v_user_id := auth.uid();
  
  -- Check if user is authorized to invite for this company
  PERFORM check_company_member_permission(v_user_id, p_company_id, ARRAY['owner', 'admin', 'manager']);
  
  -- Get company name
  SELECT name INTO v_company_name FROM companies WHERE id = p_company_id;
  IF v_company_name IS NULL THEN
    RAISE EXCEPTION 'Company not found';
  END IF;
  
  -- Get user email
  SELECT email INTO v_user_email FROM auth.users WHERE id = v_user_id;
  
  -- Create invitation
  v_token := encode(gen_random_bytes(32), 'hex');
  
  INSERT INTO company_invitations (
    company_id,
    email,
    role,
    message,
    status,
    token,
    created_by
  ) VALUES (
    p_company_id,
    p_email,
    p_role,
    p_message,
    'pending',
    v_token,
    v_user_id
  ) RETURNING id, token INTO v_invitation_id, v_invitation_token;
  
  -- Generate invitation link with new URL (removed www)
  v_invite_link := 'https://clientcomm.app/invite/' || v_invitation_id || '/' || v_invitation_token;
  
  -- Return invitation data
  RETURN jsonb_build_object(
    'success', TRUE,
    'invitation_id', v_invitation_id,
    'token', v_invitation_token,
    'email', p_email,
    'company_id', p_company_id,
    'company_name', v_company_name,
    'role', p_role,
    'invite_link', v_invite_link
  );
END;
$$;


ALTER FUNCTION "public"."send_company_invitation"("p_company_id" "uuid", "p_email" "text", "p_role" "text", "p_message" "text", "p_base_url" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."send_email"("p_to" "text", "p_subject" "text", "p_html_body" "text", "p_text_body" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_result JSONB;
BEGIN
  -- Send the email
  PERFORM pg_notify(
    'email',
    json_build_object(
      'to', p_to,
      'subject', p_subject,
      'html', p_html_body,
      'text', COALESCE(p_text_body, ''),
      'from', 'notifications@clientcomm.com'
    )::text
  );
  
  -- Build success response
  SELECT jsonb_build_object(
    'success', true,
    'email', p_to,
    'message', 'Email sent successfully'
  ) INTO v_result;
  
  RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."send_email"("p_to" "text", "p_subject" "text", "p_html_body" "text", "p_text_body" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."send_email_via_db"("p_to" "text", "p_subject" "text", "p_html_content" "text", "p_from_name" "text" DEFAULT 'ClientComm'::"text", "p_from_email" "text" DEFAULT 'noreply@clientcomm.com'::"text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_result BOOLEAN;
BEGIN
  -- Insert into emails table - Supabase will automatically process this
  INSERT INTO auth.emails (
    email,
    template_id,
    data
  ) VALUES (
    p_to,
    'custom_email', -- This is a special template ID for Supabase's custom emails
    jsonb_build_object(
      'subject', p_subject,
      'content', p_html_content,
      'from_name', p_from_name,
      'sender', p_from_email
    )
  );
  
  -- Return success
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RAISE LOG 'Error sending email: %', SQLERRM;
    RETURN FALSE;
END;
$$;


ALTER FUNCTION "public"."send_email_via_db"("p_to" "text", "p_subject" "text", "p_html_content" "text", "p_from_name" "text", "p_from_email" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."send_email_via_db"("p_to" "text", "p_subject" "text", "p_html_content" "text", "p_from_name" "text", "p_from_email" "text") IS 'Sends an email using Supabase built-in email infrastructure';



CREATE OR REPLACE FUNCTION "public"."send_invitation_email"("p_email" "text", "p_company_id" "uuid", "p_company_name" "text", "p_inviter_email" "text", "p_invitation_id" "uuid", "p_token" "uuid", "p_role" "text" DEFAULT 'member'::"text", "p_message" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_invitation_link TEXT;
  v_response JSONB;
BEGIN
  -- Generate invitation link
  v_invitation_link := 'https://app.clientcomm.com/invite/' || p_invitation_id::TEXT || '/' || p_token::TEXT;
  
  -- Return a response structure with all data needed for the Edge Function
  v_response := jsonb_build_object(
    'success', true,
    'email', p_email,
    'invitation_id', p_invitation_id,
    'token', p_token,
    'company_id', p_company_id,
    'company_name', p_company_name,
    'inviter_email', p_inviter_email,
    'role', p_role,
    'message', p_message,
    'invitation_link', v_invitation_link
  );
  
  RETURN v_response;
END;
$$;


ALTER FUNCTION "public"."send_invitation_email"("p_email" "text", "p_company_id" "uuid", "p_company_name" "text", "p_inviter_email" "text", "p_invitation_id" "uuid", "p_token" "uuid", "p_role" "text", "p_message" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."send_message_with_activity"("p_company_id" "uuid", "p_client_id" "uuid", "p_user_id" "uuid", "p_content" "text", "p_direction" "text", "p_activity_type" "text", "p_activity_title" "text", "p_activity_description" "text", "p_reference_id" "uuid" DEFAULT NULL::"uuid", "p_reference_type" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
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


ALTER FUNCTION "public"."send_message_with_activity"("p_company_id" "uuid", "p_client_id" "uuid", "p_user_id" "uuid", "p_content" "text", "p_direction" "text", "p_activity_type" "text", "p_activity_title" "text", "p_activity_description" "text", "p_reference_id" "uuid", "p_reference_type" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_activity_action_if_null"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  -- If action is NULL, set it based on activity_type
  IF NEW.action IS NULL THEN
    -- Default to 'send' for message activities
    IF NEW.activity_type LIKE '%message%' THEN
      NEW.action := 'send';
    -- Other activity types
    ELSIF NEW.activity_type LIKE '%client%' THEN
      NEW.action := 'create';
    ELSIF NEW.activity_type LIKE '%meeting%' THEN
      NEW.action := 'schedule';
    ELSE
      -- Generic fallback
      NEW.action := 'perform';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."set_activity_action_if_null"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_invitation_token"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    IF NEW.token IS NULL THEN
        NEW.token := generate_invitation_token();
    END IF;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."set_invitation_token"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_call_logs_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_call_logs_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_client_unread_count"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  client_unread INTEGER;
BEGIN
  -- Calculate unread count for the client
  SELECT COUNT(*) 
  INTO client_unread 
  FROM messages 
  WHERE client_id = COALESCE(NEW.client_id, OLD.client_id)
    AND direction = 'inbound'
    AND read_at IS NULL;
  
  -- Update the client's unread_count
  UPDATE clients
  SET unread_count = client_unread
  WHERE id = COALESCE(NEW.client_id, OLD.client_id);
  
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_client_unread_count"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_client_unread_count_manual"("client_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  client_unread INTEGER;
BEGIN
  -- Calculate unread count
  SELECT COUNT(*) 
  INTO client_unread 
  FROM messages 
  WHERE client_id = client_id
    AND direction = 'inbound'
    AND read_at IS NULL;
  
  -- Update the client
  UPDATE clients
  SET unread_count = client_unread
  WHERE id = client_id;
END;
$$;


ALTER FUNCTION "public"."update_client_unread_count_manual"("client_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_company_twilio_number"("p_company_id" "uuid", "p_twilio_phone_number" "text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_current_number TEXT;
BEGIN
  -- Get the current twilio phone number for the company
  SELECT twilio_phone_number INTO v_current_number 
  FROM public.companies 
  WHERE id = p_company_id;
  
  -- Only update if needed
  IF v_current_number IS DISTINCT FROM p_twilio_phone_number THEN
    UPDATE public.companies 
    SET twilio_phone_number = p_twilio_phone_number
    WHERE id = p_company_id;
    
    RETURN TRUE;
  END IF;
  
  RETURN FALSE;
END;
$$;


ALTER FUNCTION "public"."update_company_twilio_number"("p_company_id" "uuid", "p_twilio_phone_number" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_normalized_phone"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.normalized_phone := normalize_phone_number(NEW.phone);
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_normalized_phone"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at_column"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."verify_company"("company_id" "uuid", "company_name" "text", "company_address" "text", "metadata" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    result JSONB;
BEGIN
    -- In a real implementation, you would call an external API here
    -- For now, we'll simulate verification with basic validation
    
    -- Simplified verification logic (in production, call an actual API)
    IF company_name IS NULL OR company_name = '' THEN
        result := jsonb_build_object(
            'success', false,
            'message', 'Company name is required',
            'verified', false
        );
    ELSIF length(company_name) < 3 THEN
        result := jsonb_build_object(
            'success', false,
            'message', 'Company name is too short',
            'verified', false
        );
    ELSE
        -- "Verified" - in production this would check with a business registry API
        result := jsonb_build_object(
            'success', true,
            'message', 'Company verification successful',
            'verified', true,
            'metadata', metadata
        );
        
        -- Update company record
        UPDATE companies
        SET 
            verified = true,
            verification_status = 'verified',
            verification_details = result
        WHERE id = company_id;
    END IF;
    
    RETURN result;
END;
$$;


ALTER FUNCTION "public"."verify_company"("company_id" "uuid", "company_name" "text", "company_address" "text", "metadata" "jsonb") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."activities" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "company_id" "uuid",
    "user_id" "uuid",
    "activity_type" "text" NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "reference_id" "uuid",
    "reference_type" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "action" "text" NOT NULL
);


ALTER TABLE "public"."activities" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."availability" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid",
    "company_id" "uuid",
    "day_of_week" smallint NOT NULL,
    "start_time" time without time zone NOT NULL,
    "end_time" time without time zone NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "valid_day" CHECK ((("day_of_week" >= 0) AND ("day_of_week" <= 6))),
    CONSTRAINT "valid_time_range" CHECK (("start_time" < "end_time"))
);


ALTER TABLE "public"."availability" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."booking_page_meeting_types" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "booking_page_id" "uuid",
    "meeting_type_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."booking_page_meeting_types" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."booking_pages" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "company_id" "uuid",
    "user_id" "uuid",
    "title" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "description" "text",
    "is_active" boolean DEFAULT true,
    "theme" "json",
    "allow_self_scheduling" boolean DEFAULT true,
    "requires_approval" boolean DEFAULT false,
    "max_booking_days_in_advance" integer DEFAULT 60,
    "min_notice_hours" integer DEFAULT 24,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."booking_pages" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."clients" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "company_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "email" "text",
    "phone" "text" NOT NULL,
    "address" "text",
    "last_contact" timestamp with time zone,
    "next_contact" timestamp with time zone,
    "notes" "text",
    "status" "text" DEFAULT 'active'::"text",
    "tags" "text"[],
    "metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "chat_theme" "jsonb" DEFAULT '{"background": "#FFFFFF", "textIncoming": "#000000", "textOutgoing": "#FFFFFF", "bubbleIncoming": "#E9E9EB", "bubbleOutgoing": "#007AFF", "headerBackground": "#007AFF"}'::"jsonb",
    "normalized_phone" "text",
    "last_read_at" timestamp with time zone,
    "preferences" "jsonb" DEFAULT '{"muted": false, "aiAutoResponseEnabled": true}'::"jsonb",
    "unread_count" integer DEFAULT 0,
    "allow_ai_scheduling" boolean DEFAULT false,
    "scheduling_preferences" "jsonb" DEFAULT '{}'::"jsonb",
    CONSTRAINT "chat_theme_structure" CHECK ((("jsonb_typeof"("chat_theme") = 'object'::"text") AND ("chat_theme" ? 'headerBackground'::"text") AND ("chat_theme" ? 'bubbleOutgoing'::"text") AND ("chat_theme" ? 'textOutgoing'::"text") AND ("chat_theme" ? 'bubbleIncoming'::"text") AND ("chat_theme" ? 'textIncoming'::"text") AND ("chat_theme" ? 'background'::"text")))
);


ALTER TABLE "public"."clients" OWNER TO "postgres";


COMMENT ON COLUMN "public"."clients"."chat_theme" IS 'Customizable chat appearance settings for each client';



COMMENT ON COLUMN "public"."clients"."preferences" IS 'Client preferences including AI auto-response and notification settings';



CREATE TABLE IF NOT EXISTS "public"."company_invitations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "company_id" "uuid" NOT NULL,
    "inviter_id" "uuid" NOT NULL,
    "email" "text" NOT NULL,
    "name" "text",
    "role" "text" DEFAULT 'member'::"text" NOT NULL,
    "token" "text" NOT NULL,
    "message" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone DEFAULT ("now"() + '7 days'::interval) NOT NULL,
    "accepted_at" timestamp with time zone,
    "accepted_by" "uuid",
    "status" "text" DEFAULT 'pending'::"text",
    "metadata" "jsonb" DEFAULT '{}'::"jsonb",
    CONSTRAINT "company_invitations_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'accepted'::"text", 'declined'::"text", 'expired'::"text", 'cancelled'::"text"])))
);


ALTER TABLE "public"."company_invitations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."company_knowledge_embeddings" (
    "id" bigint NOT NULL,
    "company_id" "uuid",
    "chunk_text" "text" NOT NULL,
    "embedding" "public"."vector"(1536) NOT NULL,
    "metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"())
);


ALTER TABLE "public"."company_knowledge_embeddings" OWNER TO "postgres";


ALTER TABLE "public"."company_knowledge_embeddings" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."company_knowledge_embeddings_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."company_members" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "company_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "role" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "company_members_role_check" CHECK (("role" = ANY (ARRAY['owner'::"text", 'admin'::"text", 'member'::"text"])))
);


ALTER TABLE "public"."company_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."company_settings" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "company_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "business_hours" "jsonb" DEFAULT '{"friday": {"open": "09:00", "close": "17:00", "isOpen": true}, "monday": {"open": "09:00", "close": "17:00", "isOpen": true}, "sunday": {"open": "10:00", "close": "15:00", "isOpen": false}, "tuesday": {"open": "09:00", "close": "17:00", "isOpen": true}, "saturday": {"open": "10:00", "close": "15:00", "isOpen": false}, "thursday": {"open": "09:00", "close": "17:00", "isOpen": true}, "wednesday": {"open": "09:00", "close": "17:00", "isOpen": true}}'::"jsonb",
    "service_areas" "jsonb" DEFAULT '[]'::"jsonb",
    "ai_knowledge" "jsonb" DEFAULT '{"faq": [], "pricing": {}, "policies": [], "services": [], "specialties": []}'::"jsonb",
    "notification_preferences" "jsonb" DEFAULT '{"app_notifications": true, "sms_notifications": true, "email_notifications": true}'::"jsonb",
    "misc_settings" "jsonb" DEFAULT '{}'::"jsonb"
);


ALTER TABLE "public"."company_settings" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."email_templates" (
    "template_id" "text" NOT NULL,
    "template_name" "text" NOT NULL,
    "subject" "text" NOT NULL,
    "html_content" "text" NOT NULL,
    "is_enabled" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."email_templates" OWNER TO "postgres";


COMMENT ON TABLE "public"."email_templates" IS 'Email templates for use by both database functions and Edge Functions';



CREATE TABLE IF NOT EXISTS "public"."generator_instances" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "generator_id" "uuid",
    "client_id" "uuid",
    "is_active" boolean DEFAULT true,
    "last_run" timestamp with time zone,
    "frequency" interval DEFAULT '1 mon'::interval,
    "settings" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "company_id" "uuid" NOT NULL
);


ALTER TABLE "public"."generator_instances" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."generators" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "name" "text" NOT NULL,
    "type" "text" NOT NULL,
    "settings" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "company_id" "uuid",
    "is_active" boolean DEFAULT true NOT NULL,
    "last_run" timestamp with time zone,
    "next_run" timestamp with time zone,
    "last_message" "text",
    "prompt" "text"
);


ALTER TABLE "public"."generators" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."group_members" (
    "group_id" "uuid" NOT NULL,
    "client_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."group_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."groups" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "name" "text" NOT NULL,
    "company_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."groups" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."meeting_participants" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "meeting_id" "uuid",
    "user_id" "uuid",
    "email" "text",
    "name" "text",
    "role" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "valid_participant_status" CHECK (("status" = ANY (ARRAY['pending'::"text", 'confirmed'::"text", 'declined'::"text"]))),
    CONSTRAINT "valid_role" CHECK (("role" = ANY (ARRAY['host'::"text", 'participant'::"text", 'observer'::"text"])))
);


ALTER TABLE "public"."meeting_participants" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."meeting_types" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "company_id" "uuid",
    "name" "text" NOT NULL,
    "description" "text",
    "duration" integer NOT NULL,
    "color" "text",
    "is_default" boolean DEFAULT false,
    "requires_approval" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."meeting_types" OWNER TO "postgres";


COMMENT ON TABLE "public"."meeting_types" IS 'Meeting service types available for scheduling';



COMMENT ON COLUMN "public"."meeting_types"."duration" IS 'Default duration in minutes';



COMMENT ON COLUMN "public"."meeting_types"."color" IS 'Display color for this service type';



CREATE TABLE IF NOT EXISTS "public"."meetings" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "company_id" "uuid",
    "client_id" "uuid",
    "meeting_type_id" "uuid",
    "title" "text" NOT NULL,
    "description" "text",
    "meeting_time" timestamp with time zone NOT NULL,
    "duration" integer NOT NULL,
    "location" "text",
    "is_virtual" boolean DEFAULT true,
    "meeting_link" "text",
    "status" "text" DEFAULT 'scheduled'::"text" NOT NULL,
    "notes" "text",
    "created_by" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "reminder_sent" boolean DEFAULT false,
    "calendar_event_id" "text",
    "recurrence_type" "text",
    "recurrence_interval" integer DEFAULT 1,
    "is_all_day" boolean DEFAULT false,
    "reminder_time" "text",
    CONSTRAINT "valid_status" CHECK (("status" = ANY (ARRAY['scheduled'::"text", 'completed'::"text", 'cancelled'::"text", 'no_show'::"text"])))
);


ALTER TABLE "public"."meetings" OWNER TO "postgres";


COMMENT ON COLUMN "public"."meetings"."is_virtual" IS 'Whether this is a virtual/online meeting';



COMMENT ON COLUMN "public"."meetings"."recurrence_type" IS 'Type of recurrence: daily, weekly, monthly, yearly';



COMMENT ON COLUMN "public"."meetings"."recurrence_interval" IS 'Interval for recurrence (e.g., every 2 weeks)';



COMMENT ON COLUMN "public"."meetings"."is_all_day" IS 'Whether this is an all-day meeting';



COMMENT ON COLUMN "public"."meetings"."reminder_time" IS 'When to send a reminder: 10min, 1hr, 1day';



CREATE TABLE IF NOT EXISTS "public"."message_templates" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "company_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "content" "text" NOT NULL,
    "category" "text",
    "variables" "jsonb" DEFAULT '[]'::"jsonb",
    "is_active" boolean DEFAULT true
);


ALTER TABLE "public"."message_templates" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."messages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "company_id" "uuid" NOT NULL,
    "client_id" "uuid",
    "template_id" "uuid",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "direction" "text" DEFAULT 'outbound'::"text" NOT NULL,
    "twilio_sid" "text",
    "twilio_status" "text",
    "scheduled_for" timestamp with time zone,
    "sent_at" timestamp with time zone,
    "delivered_at" timestamp with time zone,
    "error_message" "text",
    "metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "body" "text" NOT NULL,
    "to_number" "text",
    "from_number" "text",
    "message_id" "text",
    "is_ai_response" boolean DEFAULT false,
    "needs_human" boolean DEFAULT false,
    "read_at" timestamp with time zone
);


ALTER TABLE "public"."messages" OWNER TO "postgres";


COMMENT ON COLUMN "public"."messages"."message_id" IS 'Twilio message ID for tracking delivery status';



CREATE TABLE IF NOT EXISTS "public"."oauth_tokens" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "company_id" "uuid",
    "provider" "text" NOT NULL,
    "access_token" "text" NOT NULL,
    "refresh_token" "text",
    "expires_at" timestamp with time zone,
    "token_type" "text",
    "scope" "text",
    "provider_id" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "valid_provider" CHECK (("provider" = ANY (ARRAY['google_calendar'::"text", 'outlook'::"text", 'calendly'::"text", 'setmore'::"text", 'square'::"text"])))
);


ALTER TABLE "public"."oauth_tokens" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."phone_number_changes" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "company_id" "uuid",
    "user_id" "uuid",
    "phone_number" "text",
    "action" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "phone_number_changes_action_check" CHECK (("action" = ANY (ARRAY['purchase'::"text", 'release'::"text"])))
);


ALTER TABLE "public"."phone_number_changes" OWNER TO "postgres";


COMMENT ON TABLE "public"."phone_number_changes" IS 'Tracks history of phone number changes for companies';



COMMENT ON COLUMN "public"."phone_number_changes"."phone_number" IS 'The phone number that was purchased or released';



COMMENT ON COLUMN "public"."phone_number_changes"."action" IS 'The action performed (purchase or release)';



CREATE TABLE IF NOT EXISTS "public"."push_tokens" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid",
    "token" "text" NOT NULL,
    "device_id" "text",
    "device_name" "text",
    "platform" "text",
    "active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."push_tokens" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."scheduling_providers" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "company_id" "uuid",
    "provider_type" "text" NOT NULL,
    "name" "text" NOT NULL,
    "is_active" boolean DEFAULT true,
    "is_default" boolean DEFAULT false,
    "config" "jsonb" DEFAULT '{}'::"jsonb",
    "field_mapping" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "valid_provider_type" CHECK (("provider_type" = ANY (ARRAY['internal'::"text", 'google_calendar'::"text", 'microsoft_outlook'::"text", 'calendly'::"text", 'acuity'::"text", 'custom_api'::"text"])))
);


ALTER TABLE "public"."scheduling_providers" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."subscriptions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "stripe_customer_id" "text",
    "stripe_subscription_id" "text",
    "plan_id" "text" NOT NULL,
    "status" "text" NOT NULL,
    "current_period_start" timestamp with time zone,
    "current_period_end" timestamp with time zone,
    "cancel_at_period_end" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "check_subscription_status" CHECK (("status" = ANY (ARRAY['active'::"text", 'canceled'::"text", 'incomplete'::"text", 'incomplete_expired'::"text", 'past_due'::"text", 'trialing'::"text", 'unpaid'::"text"])))
);


ALTER TABLE "public"."subscriptions" OWNER TO "postgres";


COMMENT ON TABLE "public"."subscriptions" IS 'Stores user subscription information from Stripe';



CREATE TABLE IF NOT EXISTS "public"."unavailable_dates" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid",
    "company_id" "uuid",
    "date" "date" NOT NULL,
    "reason" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."unavailable_dates" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."unknown_conversations" AS
 SELECT
        CASE
            WHEN ("messages"."direction" = 'inbound'::"text") THEN "messages"."from_number"
            ELSE "messages"."to_number"
        END AS "phone_number",
    "messages"."company_id",
    "max"("messages"."created_at") AS "last_message_at",
    "count"(*) AS "message_count"
   FROM "public"."messages"
  WHERE ("messages"."client_id" IS NULL)
  GROUP BY
        CASE
            WHEN ("messages"."direction" = 'inbound'::"text") THEN "messages"."from_number"
            ELSE "messages"."to_number"
        END, "messages"."company_id"
  ORDER BY ("max"("messages"."created_at")) DESC;


ALTER TABLE "public"."unknown_conversations" OWNER TO "postgres";


ALTER TABLE ONLY "public"."activities"
    ADD CONSTRAINT "activities_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."availability"
    ADD CONSTRAINT "availability_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."booking_page_meeting_types"
    ADD CONSTRAINT "booking_page_meeting_types_booking_page_id_meeting_type_id_key" UNIQUE ("booking_page_id", "meeting_type_id");



ALTER TABLE ONLY "public"."booking_page_meeting_types"
    ADD CONSTRAINT "booking_page_meeting_types_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."booking_pages"
    ADD CONSTRAINT "booking_pages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."booking_pages"
    ADD CONSTRAINT "booking_pages_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."call_logs"
    ADD CONSTRAINT "call_logs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."clients"
    ADD CONSTRAINT "clients_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."companies"
    ADD CONSTRAINT "companies_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."company_invitations"
    ADD CONSTRAINT "company_invitations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."company_invitations"
    ADD CONSTRAINT "company_invitations_token_key" UNIQUE ("token");



ALTER TABLE ONLY "public"."company_knowledge_embeddings"
    ADD CONSTRAINT "company_knowledge_embeddings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."company_members"
    ADD CONSTRAINT "company_members_company_id_user_id_key" UNIQUE ("company_id", "user_id");



ALTER TABLE ONLY "public"."company_members"
    ADD CONSTRAINT "company_members_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."company_settings"
    ADD CONSTRAINT "company_settings_company_id_key" UNIQUE ("company_id");



ALTER TABLE ONLY "public"."company_settings"
    ADD CONSTRAINT "company_settings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."email_templates"
    ADD CONSTRAINT "email_templates_pkey" PRIMARY KEY ("template_id");



ALTER TABLE ONLY "public"."generator_instances"
    ADD CONSTRAINT "generator_instances_generator_id_client_id_key" UNIQUE ("generator_id", "client_id");



ALTER TABLE ONLY "public"."generator_instances"
    ADD CONSTRAINT "generator_instances_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."generators"
    ADD CONSTRAINT "generators_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."group_members"
    ADD CONSTRAINT "group_members_pkey" PRIMARY KEY ("group_id", "client_id");



ALTER TABLE ONLY "public"."groups"
    ADD CONSTRAINT "groups_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."meeting_participants"
    ADD CONSTRAINT "meeting_participants_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."meeting_types"
    ADD CONSTRAINT "meeting_types_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."meetings"
    ADD CONSTRAINT "meetings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."message_templates"
    ADD CONSTRAINT "message_templates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."messages"
    ADD CONSTRAINT "messages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."oauth_tokens"
    ADD CONSTRAINT "oauth_tokens_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."phone_number_changes"
    ADD CONSTRAINT "phone_number_changes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."push_tokens"
    ADD CONSTRAINT "push_tokens_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."push_tokens"
    ADD CONSTRAINT "push_tokens_token_key" UNIQUE ("token");



ALTER TABLE ONLY "public"."scheduling_providers"
    ADD CONSTRAINT "scheduling_providers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."unavailable_dates"
    ADD CONSTRAINT "unavailable_dates_pkey" PRIMARY KEY ("id");



CREATE INDEX "activities_activity_type_idx" ON "public"."activities" USING "btree" ("activity_type");



CREATE INDEX "activities_company_id_idx" ON "public"."activities" USING "btree" ("company_id");



CREATE INDEX "activities_created_at_idx" ON "public"."activities" USING "btree" ("created_at");



CREATE INDEX "activities_reference_id_idx" ON "public"."activities" USING "btree" ("reference_id");



CREATE INDEX "company_knowledge_embeddings_company_id_idx" ON "public"."company_knowledge_embeddings" USING "btree" ("company_id");



CREATE INDEX "company_knowledge_embeddings_created_at_idx" ON "public"."company_knowledge_embeddings" USING "btree" ("created_at");



CREATE INDEX "company_knowledge_embeddings_embedding_idx" ON "public"."company_knowledge_embeddings" USING "ivfflat" ("embedding" "public"."vector_cosine_ops") WITH ("lists"='100');



CREATE INDEX "idx_call_logs_call_sid" ON "public"."call_logs" USING "btree" ("call_sid");



CREATE INDEX "idx_call_logs_company_id" ON "public"."call_logs" USING "btree" ("company_id");



CREATE INDEX "idx_call_logs_created_at" ON "public"."call_logs" USING "btree" ("created_at");



CREATE INDEX "idx_call_logs_user_id" ON "public"."call_logs" USING "btree" ("user_id");



CREATE INDEX "idx_clients_chat_theme" ON "public"."clients" USING "gin" ("chat_theme");



CREATE INDEX "idx_clients_company_id" ON "public"."clients" USING "btree" ("company_id");



CREATE INDEX "idx_clients_email" ON "public"."clients" USING "btree" ("email");



CREATE INDEX "idx_clients_normalized_phone" ON "public"."clients" USING "btree" ("normalized_phone");



CREATE INDEX "idx_clients_phone" ON "public"."clients" USING "btree" ("phone");



CREATE INDEX "idx_clients_preferences_ai_enabled" ON "public"."clients" USING "gin" ((("preferences" -> 'aiAutoResponseEnabled'::"text")));



CREATE INDEX "idx_clients_status" ON "public"."clients" USING "btree" ("status");



CREATE INDEX "idx_clients_unread_count" ON "public"."clients" USING "btree" ("unread_count");



CREATE INDEX "idx_companies_status" ON "public"."companies" USING "btree" ("status");



CREATE INDEX "idx_companies_twilio_phone" ON "public"."companies" USING "btree" ("twilio_phone_number");



CREATE INDEX "idx_companies_twilio_phone_number" ON "public"."companies" USING "btree" ("twilio_phone_number");



CREATE INDEX "idx_companies_user_id" ON "public"."companies" USING "btree" ("user_id");



CREATE INDEX "idx_company_invitations_company_id" ON "public"."company_invitations" USING "btree" ("company_id");



CREATE INDEX "idx_company_invitations_email" ON "public"."company_invitations" USING "btree" ("email");



CREATE INDEX "idx_company_invitations_status" ON "public"."company_invitations" USING "btree" ("status");



CREATE INDEX "idx_company_invitations_token" ON "public"."company_invitations" USING "btree" ("token");



CREATE INDEX "idx_company_members_company_id" ON "public"."company_members" USING "btree" ("company_id");



CREATE INDEX "idx_company_members_company_user" ON "public"."company_members" USING "btree" ("company_id", "user_id");



CREATE INDEX "idx_company_members_lookup" ON "public"."company_members" USING "btree" ("company_id", "user_id");



CREATE INDEX "idx_company_members_user_id" ON "public"."company_members" USING "btree" ("user_id");



CREATE INDEX "idx_company_members_user_id_company_id" ON "public"."company_members" USING "btree" ("user_id", "company_id");



CREATE INDEX "idx_generator_instances_client_id" ON "public"."generator_instances" USING "btree" ("client_id");



CREATE INDEX "idx_generator_instances_company_id" ON "public"."generator_instances" USING "btree" ("company_id");



CREATE INDEX "idx_generator_instances_generator_id" ON "public"."generator_instances" USING "btree" ("generator_id");



CREATE INDEX "idx_generators_prompt" ON "public"."generators" USING "btree" ("prompt");



CREATE INDEX "idx_meeting_types_company_id" ON "public"."meeting_types" USING "btree" ("company_id");



CREATE INDEX "idx_meetings_recurrence" ON "public"."meetings" USING "btree" ("recurrence_type") WHERE ("recurrence_type" IS NOT NULL);



CREATE INDEX "idx_message_templates_company_id" ON "public"."message_templates" USING "btree" ("company_id");



CREATE INDEX "idx_messages_client_id" ON "public"."messages" USING "btree" ("client_id");



CREATE INDEX "idx_messages_company_id" ON "public"."messages" USING "btree" ("company_id");



CREATE INDEX "idx_messages_from_to_numbers" ON "public"."messages" USING "btree" ("from_number", "to_number");



CREATE INDEX "idx_messages_read_status" ON "public"."messages" USING "btree" ("client_id", "direction", "read_at");



CREATE INDEX "idx_messages_scheduled_for" ON "public"."messages" USING "btree" ("scheduled_for");



CREATE INDEX "idx_messages_status" ON "public"."messages" USING "btree" ("status");



CREATE INDEX "idx_messages_template_id" ON "public"."messages" USING "btree" ("template_id");



CREATE INDEX "idx_messages_twilio_sid" ON "public"."messages" USING "btree" ("twilio_sid");



CREATE INDEX "idx_phone_number_changes_company_id" ON "public"."phone_number_changes" USING "btree" ("company_id");



CREATE INDEX "idx_push_tokens_active" ON "public"."push_tokens" USING "btree" ("active");



CREATE INDEX "idx_push_tokens_user_id" ON "public"."push_tokens" USING "btree" ("user_id");



CREATE INDEX "idx_subscriptions_stripe_subscription_id" ON "public"."subscriptions" USING "btree" ("stripe_subscription_id");



CREATE INDEX "idx_subscriptions_user_id" ON "public"."subscriptions" USING "btree" ("user_id");



CREATE INDEX "messages_message_id_idx" ON "public"."messages" USING "btree" ("message_id");



CREATE INDEX "oauth_tokens_company_provider_idx" ON "public"."oauth_tokens" USING "btree" ("company_id", "provider");



CREATE UNIQUE INDEX "scheduling_providers_default_idx" ON "public"."scheduling_providers" USING "btree" ("company_id") WHERE ("is_default" = true);



CREATE OR REPLACE TRIGGER "after_insert_company" AFTER INSERT ON "public"."companies" FOR EACH ROW EXECUTE FUNCTION "public"."auto_add_company_owner"();



CREATE OR REPLACE TRIGGER "associate_messages_after_client_insert" AFTER INSERT ON "public"."clients" FOR EACH ROW EXECUTE FUNCTION "public"."associate_messages_with_new_client"();



CREATE OR REPLACE TRIGGER "auto_associate_message_with_client_trigger_v2" BEFORE INSERT ON "public"."messages" FOR EACH ROW EXECUTE FUNCTION "public"."auto_associate_message_with_client_v2"();



CREATE OR REPLACE TRIGGER "before_company_insert" BEFORE INSERT ON "public"."companies" FOR EACH ROW EXECUTE FUNCTION "public"."ensure_company_user_and_owner"();



CREATE OR REPLACE TRIGGER "before_insert_activities_set_action" BEFORE INSERT ON "public"."activities" FOR EACH ROW EXECUTE FUNCTION "public"."set_activity_action_if_null"();



CREATE OR REPLACE TRIGGER "before_insert_company" BEFORE INSERT ON "public"."companies" FOR EACH ROW EXECUTE FUNCTION "public"."ensure_company_user_id"();



CREATE OR REPLACE TRIGGER "before_insert_company_invitation" BEFORE INSERT ON "public"."company_invitations" FOR EACH ROW EXECUTE FUNCTION "public"."set_invitation_token"();



CREATE OR REPLACE TRIGGER "client_activity_trigger" AFTER INSERT ON "public"."clients" FOR EACH ROW EXECUTE FUNCTION "public"."create_activity_from_client"();



CREATE OR REPLACE TRIGGER "company_invitation_email_trigger" AFTER INSERT OR UPDATE ON "public"."company_invitations" FOR EACH ROW EXECUTE FUNCTION "public"."process_invitation_email"();



CREATE OR REPLACE TRIGGER "create_client_activity" AFTER INSERT ON "public"."clients" FOR EACH ROW EXECUTE FUNCTION "public"."create_activity"('client');



CREATE OR REPLACE TRIGGER "create_generator_activity" AFTER INSERT ON "public"."generators" FOR EACH ROW EXECUTE FUNCTION "public"."create_activity"('generator');



CREATE OR REPLACE TRIGGER "ensure_company_has_settings" AFTER INSERT ON "public"."companies" FOR EACH ROW EXECUTE FUNCTION "public"."create_default_company_settings"();



CREATE OR REPLACE TRIGGER "generator_activity_trigger" AFTER INSERT ON "public"."generators" FOR EACH ROW EXECUTE FUNCTION "public"."create_activity_from_generator"();



CREATE OR REPLACE TRIGGER "normalize_phone_on_insert_update" BEFORE INSERT OR UPDATE ON "public"."clients" FOR EACH ROW EXECUTE FUNCTION "public"."update_normalized_phone"();



CREATE OR REPLACE TRIGGER "update_availability_updated_at" BEFORE UPDATE ON "public"."availability" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_booking_pages_updated_at" BEFORE UPDATE ON "public"."booking_pages" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_call_logs_updated_at_trigger" BEFORE UPDATE ON "public"."call_logs" FOR EACH ROW EXECUTE FUNCTION "public"."update_call_logs_updated_at"();



CREATE OR REPLACE TRIGGER "update_clients_updated_at" BEFORE UPDATE ON "public"."clients" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_companies_updated_at" BEFORE UPDATE ON "public"."companies" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_company_settings_updated_at" BEFORE UPDATE ON "public"."company_settings" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_meeting_participants_updated_at" BEFORE UPDATE ON "public"."meeting_participants" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_meeting_types_updated_at" BEFORE UPDATE ON "public"."meeting_types" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_meetings_updated_at" BEFORE UPDATE ON "public"."meetings" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_message_templates_updated_at" BEFORE UPDATE ON "public"."message_templates" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_push_tokens_updated_at" BEFORE UPDATE ON "public"."push_tokens" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_subscriptions_updated_at" BEFORE UPDATE ON "public"."subscriptions" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_unavailable_dates_updated_at" BEFORE UPDATE ON "public"."unavailable_dates" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



ALTER TABLE ONLY "public"."activities"
    ADD CONSTRAINT "activities_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."activities"
    ADD CONSTRAINT "activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."availability"
    ADD CONSTRAINT "availability_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."availability"
    ADD CONSTRAINT "availability_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."booking_page_meeting_types"
    ADD CONSTRAINT "booking_page_meeting_types_booking_page_id_fkey" FOREIGN KEY ("booking_page_id") REFERENCES "public"."booking_pages"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."booking_page_meeting_types"
    ADD CONSTRAINT "booking_page_meeting_types_meeting_type_id_fkey" FOREIGN KEY ("meeting_type_id") REFERENCES "public"."meeting_types"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."booking_pages"
    ADD CONSTRAINT "booking_pages_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."booking_pages"
    ADD CONSTRAINT "booking_pages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."call_logs"
    ADD CONSTRAINT "call_logs_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."call_logs"
    ADD CONSTRAINT "call_logs_ended_by_user_fkey" FOREIGN KEY ("ended_by_user") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."call_logs"
    ADD CONSTRAINT "call_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."clients"
    ADD CONSTRAINT "clients_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."companies"
    ADD CONSTRAINT "companies_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."companies"
    ADD CONSTRAINT "companies_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."company_invitations"
    ADD CONSTRAINT "company_invitations_accepted_by_fkey" FOREIGN KEY ("accepted_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."company_invitations"
    ADD CONSTRAINT "company_invitations_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."company_invitations"
    ADD CONSTRAINT "company_invitations_inviter_id_fkey" FOREIGN KEY ("inviter_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."company_knowledge_embeddings"
    ADD CONSTRAINT "company_knowledge_embeddings_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."company_members"
    ADD CONSTRAINT "company_members_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."company_members"
    ADD CONSTRAINT "company_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."company_settings"
    ADD CONSTRAINT "company_settings_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."phone_number_changes"
    ADD CONSTRAINT "fk_company" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."call_logs"
    ADD CONSTRAINT "fk_company" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."generator_instances"
    ADD CONSTRAINT "generator_instances_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."generator_instances"
    ADD CONSTRAINT "generator_instances_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id");



ALTER TABLE ONLY "public"."generator_instances"
    ADD CONSTRAINT "generator_instances_generator_id_fkey" FOREIGN KEY ("generator_id") REFERENCES "public"."generators"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."generators"
    ADD CONSTRAINT "generators_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id");



ALTER TABLE ONLY "public"."group_members"
    ADD CONSTRAINT "group_members_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."group_members"
    ADD CONSTRAINT "group_members_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."groups"
    ADD CONSTRAINT "groups_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."meeting_participants"
    ADD CONSTRAINT "meeting_participants_meeting_id_fkey" FOREIGN KEY ("meeting_id") REFERENCES "public"."meetings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."meeting_participants"
    ADD CONSTRAINT "meeting_participants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."meeting_types"
    ADD CONSTRAINT "meeting_types_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."meetings"
    ADD CONSTRAINT "meetings_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."meetings"
    ADD CONSTRAINT "meetings_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."meetings"
    ADD CONSTRAINT "meetings_meeting_type_id_fkey" FOREIGN KEY ("meeting_type_id") REFERENCES "public"."meeting_types"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."message_templates"
    ADD CONSTRAINT "message_templates_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."messages"
    ADD CONSTRAINT "messages_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."messages"
    ADD CONSTRAINT "messages_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."messages"
    ADD CONSTRAINT "messages_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "public"."message_templates"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."oauth_tokens"
    ADD CONSTRAINT "oauth_tokens_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."phone_number_changes"
    ADD CONSTRAINT "phone_number_changes_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."phone_number_changes"
    ADD CONSTRAINT "phone_number_changes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."push_tokens"
    ADD CONSTRAINT "push_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."scheduling_providers"
    ADD CONSTRAINT "scheduling_providers_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."unavailable_dates"
    ADD CONSTRAINT "unavailable_dates_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."unavailable_dates"
    ADD CONSTRAINT "unavailable_dates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



CREATE POLICY "Company members can view invitations" ON "public"."company_invitations" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "company_invitations"."company_id") AND ("company_members"."user_id" = "auth"."uid"())))));



CREATE POLICY "Company owners and admins can create invitations" ON "public"."company_invitations" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "company_invitations"."company_id") AND ("company_members"."user_id" = "auth"."uid"()) AND ("company_members"."role" = ANY (ARRAY['owner'::"text", 'admin'::"text"]))))));



CREATE POLICY "Company owners and admins can delete invitations" ON "public"."company_invitations" FOR DELETE USING ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "company_invitations"."company_id") AND ("company_members"."user_id" = "auth"."uid"()) AND ("company_members"."role" = ANY (ARRAY['owner'::"text", 'admin'::"text"]))))));



CREATE POLICY "Company owners, admins, or invitees can update invitations" ON "public"."company_invitations" FOR UPDATE USING (((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "company_invitations"."company_id") AND ("company_members"."user_id" = "auth"."uid"()) AND ("company_members"."role" = ANY (ARRAY['owner'::"text", 'admin'::"text"]))))) OR ("email" = (( SELECT "users"."email"
   FROM "auth"."users"
  WHERE ("users"."id" = "auth"."uid"())))::"text")));



CREATE POLICY "Invitations are visible to the company admins and the invitee" ON "public"."company_invitations" FOR SELECT USING (((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "company_invitations"."company_id") AND ("company_members"."user_id" = "auth"."uid"()) AND ("company_members"."role" = ANY (ARRAY['owner'::"text", 'admin'::"text", 'manager'::"text"]))))) OR ("email" = (( SELECT "users"."email"
   FROM "auth"."users"
  WHERE ("users"."id" = "auth"."uid"())))::"text")));



CREATE POLICY "Service role can access all push tokens" ON "public"."push_tokens" TO "service_role" USING (true);



CREATE POLICY "Service role can do all" ON "public"."subscriptions" TO "service_role" USING (true);



CREATE POLICY "Service role can do anything" ON "public"."clients" TO "service_role" USING (true) WITH CHECK (true);



CREATE POLICY "Service role can do anything with messages" ON "public"."messages" TO "service_role" USING (true) WITH CHECK (true);



CREATE POLICY "Service role can manage email templates" ON "public"."email_templates" USING ((("auth"."jwt"() IS NOT NULL) AND (("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text"))) WITH CHECK ((("auth"."jwt"() IS NOT NULL) AND (("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text")));



CREATE POLICY "Users can create messages for their company" ON "public"."messages" FOR INSERT WITH CHECK (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"()))));



CREATE POLICY "Users can create templates for their company" ON "public"."message_templates" FOR INSERT WITH CHECK (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"()))));



CREATE POLICY "Users can delete their company's messages" ON "public"."messages" FOR DELETE USING (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"()))));



CREATE POLICY "Users can delete their company's templates" ON "public"."message_templates" FOR DELETE USING (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"()))));



CREATE POLICY "Users can delete their own push tokens" ON "public"."push_tokens" FOR DELETE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert call logs for their companies" ON "public"."call_logs" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "call_logs"."company_id") AND ("company_members"."user_id" = "auth"."uid"())))));



CREATE POLICY "Users can insert settings for their company" ON "public"."company_settings" FOR INSERT WITH CHECK (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"()))));



CREATE POLICY "Users can insert their own messages" ON "public"."messages" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "company_id"));



CREATE POLICY "Users can insert their own push tokens" ON "public"."push_tokens" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can manage their group members" ON "public"."group_members" USING ((EXISTS ( SELECT 1
   FROM "public"."groups" "g"
  WHERE (("g"."id" = "group_members"."group_id") AND ("g"."company_id" = (("auth"."jwt"() ->> 'company_id'::"text"))::"uuid")))));



CREATE POLICY "Users can manage their groups" ON "public"."groups" USING (("company_id" = (("auth"."jwt"() ->> 'company_id'::"text"))::"uuid"));



CREATE POLICY "Users can record phone number changes for their companies" ON "public"."phone_number_changes" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "phone_number_changes"."company_id") AND ("company_members"."user_id" = "auth"."uid"()) AND ("company_members"."role" = ANY (ARRAY['owner'::"text", 'admin'::"text"]))))));



CREATE POLICY "Users can update call logs for their companies" ON "public"."call_logs" FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "call_logs"."company_id") AND ("company_members"."user_id" = "auth"."uid"())))));



CREATE POLICY "Users can update their company's messages" ON "public"."messages" FOR UPDATE USING (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"())))) WITH CHECK (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"()))));



CREATE POLICY "Users can update their company's settings" ON "public"."company_settings" FOR UPDATE USING (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"())))) WITH CHECK (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"()))));



CREATE POLICY "Users can update their company's templates" ON "public"."message_templates" FOR UPDATE USING (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"())))) WITH CHECK (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"()))));



CREATE POLICY "Users can update their own push tokens" ON "public"."push_tokens" FOR UPDATE USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view own subscriptions" ON "public"."subscriptions" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their company's call logs" ON "public"."call_logs" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "call_logs"."company_id") AND ("company_members"."user_id" = "auth"."uid"())))));



CREATE POLICY "Users can view their company's messages" ON "public"."messages" FOR SELECT USING (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"()))));



CREATE POLICY "Users can view their company's phone number changes" ON "public"."phone_number_changes" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "phone_number_changes"."company_id") AND ("company_members"."user_id" = "auth"."uid"())))));



CREATE POLICY "Users can view their company's settings" ON "public"."company_settings" FOR SELECT USING (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"()))));



CREATE POLICY "Users can view their company's templates" ON "public"."message_templates" FOR SELECT USING (("company_id" IN ( SELECT "companies"."id"
   FROM "public"."companies"
  WHERE ("companies"."owner_id" = "auth"."uid"()))));



CREATE POLICY "Users can view their own company memberships" ON "public"."company_members" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their own messages" ON "public"."messages" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "company_id"));



CREATE POLICY "Users can view their own push tokens" ON "public"."push_tokens" FOR SELECT USING (("auth"."uid"() = "user_id"));



ALTER TABLE "public"."activities" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "activities_policy" ON "public"."activities" USING (true);



ALTER TABLE "public"."availability" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "availability_policy" ON "public"."availability" USING (true);



ALTER TABLE "public"."booking_page_meeting_types" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "booking_page_meeting_types_policy" ON "public"."booking_page_meeting_types" USING (true);



ALTER TABLE "public"."booking_pages" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "booking_pages_policy" ON "public"."booking_pages" USING (true);



ALTER TABLE "public"."companies" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "company_insert_any" ON "public"."companies" FOR INSERT WITH CHECK (true);



ALTER TABLE "public"."company_invitations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."company_members" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "company_select_member" ON "public"."companies" FOR SELECT USING (("id" IN ( SELECT "company_members"."company_id"
   FROM "public"."company_members"
  WHERE ("company_members"."user_id" = "auth"."uid"()))));



CREATE POLICY "company_select_owned" ON "public"."companies" FOR SELECT USING (("user_id" = "auth"."uid"()));



ALTER TABLE "public"."company_settings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."email_templates" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."generators" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."group_members" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."groups" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."meeting_participants" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "meeting_participants_policy" ON "public"."meeting_participants" USING (true);



ALTER TABLE "public"."meeting_types" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "meeting_types_policy" ON "public"."meeting_types" USING (true);



ALTER TABLE "public"."meetings" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "meetings_policy" ON "public"."meetings" USING (true);



CREATE POLICY "member_delete_own" ON "public"."company_members" FOR DELETE USING (("user_id" = "auth"."uid"()));



CREATE POLICY "member_insert_self" ON "public"."company_members" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "member_update_own" ON "public"."company_members" FOR UPDATE USING (("user_id" = "auth"."uid"()));



CREATE POLICY "member_view_own" ON "public"."company_members" FOR SELECT USING (("user_id" = "auth"."uid"()));



ALTER TABLE "public"."message_templates" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."oauth_tokens" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "oauth_tokens_company_policy" ON "public"."oauth_tokens" USING (("company_id" = (("auth"."jwt"() ->> 'companyId'::"text"))::"uuid"));



ALTER TABLE "public"."push_tokens" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "strict_clients_delete_isolation" ON "public"."clients" FOR DELETE USING ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "clients"."company_id") AND ("company_members"."user_id" = "auth"."uid"()) AND ("company_members"."role" = ANY (ARRAY['owner'::"text", 'admin'::"text"]))))));



CREATE POLICY "strict_clients_insert_isolation" ON "public"."clients" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "clients"."company_id") AND ("company_members"."user_id" = "auth"."uid"())))));



CREATE POLICY "strict_clients_select_isolation" ON "public"."clients" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "clients"."company_id") AND ("company_members"."user_id" = "auth"."uid"())))));



CREATE POLICY "strict_clients_update_isolation" ON "public"."clients" FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "clients"."company_id") AND ("company_members"."user_id" = "auth"."uid"())))));



CREATE POLICY "strict_company_delete_isolation" ON "public"."companies" FOR DELETE USING ((("user_id" = "auth"."uid"()) OR (EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "companies"."id") AND ("company_members"."user_id" = "auth"."uid"()) AND ("company_members"."role" = 'owner'::"text"))))));



CREATE POLICY "strict_company_insert_isolation" ON "public"."companies" FOR INSERT WITH CHECK (true);



CREATE POLICY "strict_company_update_isolation" ON "public"."companies" FOR UPDATE USING ((("user_id" = "auth"."uid"()) OR (EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "companies"."id") AND ("company_members"."user_id" = "auth"."uid"()) AND ("company_members"."role" = 'owner'::"text"))))));



CREATE POLICY "strict_generators_isolation" ON "public"."generators" USING ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "generators"."company_id") AND ("company_members"."user_id" = "auth"."uid"())))));



CREATE POLICY "strict_messages_isolation" ON "public"."messages" USING ((EXISTS ( SELECT 1
   FROM "public"."company_members"
  WHERE (("company_members"."company_id" = "messages"."company_id") AND ("company_members"."user_id" = "auth"."uid"())))));



ALTER TABLE "public"."subscriptions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."unavailable_dates" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "unavailable_dates_policy" ON "public"."unavailable_dates" USING (true);



CREATE POLICY "webhook_service_role_full_access_policy" ON "public"."companies" TO "service_role" USING (true) WITH CHECK (true);



COMMENT ON POLICY "webhook_service_role_full_access_policy" ON "public"."companies" IS 'Ensures webhook and API services have full access to companies table regardless of RLS';





ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";






ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."activities";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."availability";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."booking_page_meeting_types";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."booking_pages";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."call_logs";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."clients";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."companies";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."company_knowledge_embeddings";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."company_members";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."company_settings";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."generator_instances";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."generators";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."group_members";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."groups";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."meeting_participants";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."meeting_types";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."meetings";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."messages";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."unavailable_dates";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";






GRANT ALL ON FUNCTION "public"."halfvec_in"("cstring", "oid", integer) TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_in"("cstring", "oid", integer) TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_in"("cstring", "oid", integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_in"("cstring", "oid", integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_out"("public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_out"("public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_out"("public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_out"("public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_recv"("internal", "oid", integer) TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_recv"("internal", "oid", integer) TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_recv"("internal", "oid", integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_recv"("internal", "oid", integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_send"("public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_send"("public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_send"("public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_send"("public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_typmod_in"("cstring"[]) TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_typmod_in"("cstring"[]) TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_typmod_in"("cstring"[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_typmod_in"("cstring"[]) TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_in"("cstring", "oid", integer) TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_in"("cstring", "oid", integer) TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_in"("cstring", "oid", integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_in"("cstring", "oid", integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_out"("public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_out"("public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_out"("public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_out"("public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_recv"("internal", "oid", integer) TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_recv"("internal", "oid", integer) TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_recv"("internal", "oid", integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_recv"("internal", "oid", integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_send"("public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_send"("public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_send"("public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_send"("public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_typmod_in"("cstring"[]) TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_typmod_in"("cstring"[]) TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_typmod_in"("cstring"[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_typmod_in"("cstring"[]) TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_in"("cstring", "oid", integer) TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_in"("cstring", "oid", integer) TO "anon";
GRANT ALL ON FUNCTION "public"."vector_in"("cstring", "oid", integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_in"("cstring", "oid", integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_out"("public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_out"("public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_out"("public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_out"("public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_recv"("internal", "oid", integer) TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_recv"("internal", "oid", integer) TO "anon";
GRANT ALL ON FUNCTION "public"."vector_recv"("internal", "oid", integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_recv"("internal", "oid", integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_send"("public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_send"("public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_send"("public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_send"("public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_typmod_in"("cstring"[]) TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_typmod_in"("cstring"[]) TO "anon";
GRANT ALL ON FUNCTION "public"."vector_typmod_in"("cstring"[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_typmod_in"("cstring"[]) TO "service_role";



GRANT ALL ON FUNCTION "public"."array_to_halfvec"(real[], integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."array_to_halfvec"(real[], integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."array_to_halfvec"(real[], integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."array_to_halfvec"(real[], integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(real[], integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(real[], integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(real[], integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(real[], integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."array_to_vector"(real[], integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."array_to_vector"(real[], integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."array_to_vector"(real[], integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."array_to_vector"(real[], integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."array_to_halfvec"(double precision[], integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."array_to_halfvec"(double precision[], integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."array_to_halfvec"(double precision[], integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."array_to_halfvec"(double precision[], integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(double precision[], integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(double precision[], integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(double precision[], integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(double precision[], integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."array_to_vector"(double precision[], integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."array_to_vector"(double precision[], integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."array_to_vector"(double precision[], integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."array_to_vector"(double precision[], integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."array_to_halfvec"(integer[], integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."array_to_halfvec"(integer[], integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."array_to_halfvec"(integer[], integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."array_to_halfvec"(integer[], integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(integer[], integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(integer[], integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(integer[], integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(integer[], integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."array_to_vector"(integer[], integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."array_to_vector"(integer[], integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."array_to_vector"(integer[], integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."array_to_vector"(integer[], integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."array_to_halfvec"(numeric[], integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."array_to_halfvec"(numeric[], integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."array_to_halfvec"(numeric[], integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."array_to_halfvec"(numeric[], integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(numeric[], integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(numeric[], integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(numeric[], integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."array_to_sparsevec"(numeric[], integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."array_to_vector"(numeric[], integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."array_to_vector"(numeric[], integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."array_to_vector"(numeric[], integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."array_to_vector"(numeric[], integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_to_float4"("public"."halfvec", integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_to_float4"("public"."halfvec", integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_to_float4"("public"."halfvec", integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_to_float4"("public"."halfvec", integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec"("public"."halfvec", integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec"("public"."halfvec", integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec"("public"."halfvec", integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec"("public"."halfvec", integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_to_sparsevec"("public"."halfvec", integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_to_sparsevec"("public"."halfvec", integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_to_sparsevec"("public"."halfvec", integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_to_sparsevec"("public"."halfvec", integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_to_vector"("public"."halfvec", integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_to_vector"("public"."halfvec", integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_to_vector"("public"."halfvec", integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_to_vector"("public"."halfvec", integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_to_halfvec"("public"."sparsevec", integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_to_halfvec"("public"."sparsevec", integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_to_halfvec"("public"."sparsevec", integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_to_halfvec"("public"."sparsevec", integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec"("public"."sparsevec", integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec"("public"."sparsevec", integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec"("public"."sparsevec", integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec"("public"."sparsevec", integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_to_vector"("public"."sparsevec", integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_to_vector"("public"."sparsevec", integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_to_vector"("public"."sparsevec", integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_to_vector"("public"."sparsevec", integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_to_float4"("public"."vector", integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_to_float4"("public"."vector", integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."vector_to_float4"("public"."vector", integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_to_float4"("public"."vector", integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_to_halfvec"("public"."vector", integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_to_halfvec"("public"."vector", integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."vector_to_halfvec"("public"."vector", integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_to_halfvec"("public"."vector", integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_to_sparsevec"("public"."vector", integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_to_sparsevec"("public"."vector", integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."vector_to_sparsevec"("public"."vector", integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_to_sparsevec"("public"."vector", integer, boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."vector"("public"."vector", integer, boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."vector"("public"."vector", integer, boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."vector"("public"."vector", integer, boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector"("public"."vector", integer, boolean) TO "service_role";




















































































































































































GRANT ALL ON FUNCTION "public"."accept_company_invitation"("invitation_token" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."accept_company_invitation"("invitation_token" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."accept_company_invitation"("invitation_token" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."accept_company_invitation"("p_invitation_id" "uuid", "p_token" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."accept_company_invitation"("p_invitation_id" "uuid", "p_token" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."accept_company_invitation"("p_invitation_id" "uuid", "p_token" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."add_column_if_not_exists"("p_table_name" "text", "p_column_name" "text", "p_column_type" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."add_column_if_not_exists"("p_table_name" "text", "p_column_name" "text", "p_column_type" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."add_column_if_not_exists"("p_table_name" "text", "p_column_name" "text", "p_column_type" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."api_send_message"("p_body" "text", "p_client_id" "uuid", "p_company_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."api_send_message"("p_body" "text", "p_client_id" "uuid", "p_company_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."api_send_message"("p_body" "text", "p_client_id" "uuid", "p_company_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."associate_messages_with_client"("client_id_param" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."associate_messages_with_client"("client_id_param" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."associate_messages_with_client"("client_id_param" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."associate_messages_with_new_client"() TO "anon";
GRANT ALL ON FUNCTION "public"."associate_messages_with_new_client"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."associate_messages_with_new_client"() TO "service_role";



GRANT ALL ON FUNCTION "public"."auto_add_company_owner"() TO "anon";
GRANT ALL ON FUNCTION "public"."auto_add_company_owner"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."auto_add_company_owner"() TO "service_role";



GRANT ALL ON FUNCTION "public"."auto_associate_message_with_client"() TO "anon";
GRANT ALL ON FUNCTION "public"."auto_associate_message_with_client"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."auto_associate_message_with_client"() TO "service_role";



GRANT ALL ON FUNCTION "public"."auto_associate_message_with_client_v2"() TO "anon";
GRANT ALL ON FUNCTION "public"."auto_associate_message_with_client_v2"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."auto_associate_message_with_client_v2"() TO "service_role";



GRANT ALL ON FUNCTION "public"."binary_quantize"("public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."binary_quantize"("public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."binary_quantize"("public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."binary_quantize"("public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."binary_quantize"("public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."binary_quantize"("public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."binary_quantize"("public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."binary_quantize"("public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."bytea_to_text"("data" "bytea") TO "postgres";
GRANT ALL ON FUNCTION "public"."bytea_to_text"("data" "bytea") TO "anon";
GRANT ALL ON FUNCTION "public"."bytea_to_text"("data" "bytea") TO "authenticated";
GRANT ALL ON FUNCTION "public"."bytea_to_text"("data" "bytea") TO "service_role";



GRANT ALL ON FUNCTION "public"."cancel_company_invitation"("p_invitation_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."cancel_company_invitation"("p_invitation_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."cancel_company_invitation"("p_invitation_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."check_column_exists"("p_table_name" "text", "p_column_name" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."check_column_exists"("p_table_name" "text", "p_column_name" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."check_column_exists"("p_table_name" "text", "p_column_name" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."check_company_member_permission"("p_user_id" "uuid", "p_company_id" "uuid", "p_allowed_roles" "text"[]) TO "anon";
GRANT ALL ON FUNCTION "public"."check_company_member_permission"("p_user_id" "uuid", "p_company_id" "uuid", "p_allowed_roles" "text"[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."check_company_member_permission"("p_user_id" "uuid", "p_company_id" "uuid", "p_allowed_roles" "text"[]) TO "service_role";



GRANT ALL ON FUNCTION "public"."check_for_invitations"() TO "anon";
GRANT ALL ON FUNCTION "public"."check_for_invitations"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."check_for_invitations"() TO "service_role";



GRANT ALL ON FUNCTION "public"."cosine_distance"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."cosine_distance"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."cosine_distance"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."cosine_distance"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."cosine_distance"("public"."sparsevec", "public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."cosine_distance"("public"."sparsevec", "public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."cosine_distance"("public"."sparsevec", "public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."cosine_distance"("public"."sparsevec", "public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."cosine_distance"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."cosine_distance"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."cosine_distance"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."cosine_distance"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."create_activity"() TO "anon";
GRANT ALL ON FUNCTION "public"."create_activity"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_activity"() TO "service_role";



GRANT ALL ON FUNCTION "public"."create_activity_from_client"() TO "anon";
GRANT ALL ON FUNCTION "public"."create_activity_from_client"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_activity_from_client"() TO "service_role";



GRANT ALL ON FUNCTION "public"."create_activity_from_generator"() TO "anon";
GRANT ALL ON FUNCTION "public"."create_activity_from_generator"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_activity_from_generator"() TO "service_role";



GRANT ALL ON FUNCTION "public"."create_company_with_membership"("p_name" "text", "p_status" "text", "p_metrics" "jsonb", "p_settings" "jsonb", "p_phone" "text", "p_address" "text", "p_city" "text", "p_country" "text", "p_business_hours" "text", "p_twilio_phone_number" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."create_company_with_membership"("p_name" "text", "p_status" "text", "p_metrics" "jsonb", "p_settings" "jsonb", "p_phone" "text", "p_address" "text", "p_city" "text", "p_country" "text", "p_business_hours" "text", "p_twilio_phone_number" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_company_with_membership"("p_name" "text", "p_status" "text", "p_metrics" "jsonb", "p_settings" "jsonb", "p_phone" "text", "p_address" "text", "p_city" "text", "p_country" "text", "p_business_hours" "text", "p_twilio_phone_number" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."create_default_company_settings"() TO "anon";
GRANT ALL ON FUNCTION "public"."create_default_company_settings"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_default_company_settings"() TO "service_role";



GRANT ALL ON FUNCTION "public"."ensure_company_user_and_owner"() TO "anon";
GRANT ALL ON FUNCTION "public"."ensure_company_user_and_owner"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."ensure_company_user_and_owner"() TO "service_role";



GRANT ALL ON FUNCTION "public"."ensure_company_user_id"() TO "anon";
GRANT ALL ON FUNCTION "public"."ensure_company_user_id"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."ensure_company_user_id"() TO "service_role";



GRANT ALL ON TABLE "public"."companies" TO "anon";
GRANT ALL ON TABLE "public"."companies" TO "authenticated";
GRANT ALL ON TABLE "public"."companies" TO "service_role";



GRANT ALL ON FUNCTION "public"."find_active_companies"() TO "anon";
GRANT ALL ON FUNCTION "public"."find_active_companies"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."find_active_companies"() TO "service_role";



GRANT ALL ON FUNCTION "public"."find_client_by_phone_number"("phone_number" "text", "company_id_param" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."find_client_by_phone_number"("phone_number" "text", "company_id_param" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."find_client_by_phone_number"("phone_number" "text", "company_id_param" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."find_company_by_id"("company_id_param" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."find_company_by_id"("company_id_param" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."find_company_by_id"("company_id_param" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."find_company_by_phone"("phone_number_param" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."find_company_by_phone"("phone_number_param" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."find_company_by_phone"("phone_number_param" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."find_company_by_twilio_number"("twilio_number" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."find_company_by_twilio_number"("twilio_number" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."find_company_by_twilio_number"("twilio_number" "text") TO "service_role";



GRANT ALL ON TABLE "public"."call_logs" TO "anon";
GRANT ALL ON TABLE "public"."call_logs" TO "authenticated";
GRANT ALL ON TABLE "public"."call_logs" TO "service_role";



GRANT ALL ON FUNCTION "public"."find_incoming_calls"("user_id_param" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."find_incoming_calls"("user_id_param" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."find_incoming_calls"("user_id_param" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."find_messages_by_phone"("phone_param" "text", "company_id_param" "uuid", "limit_param" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."find_messages_by_phone"("phone_param" "text", "company_id_param" "uuid", "limit_param" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."find_messages_by_phone"("phone_param" "text", "company_id_param" "uuid", "limit_param" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."find_unassociated_messages"() TO "anon";
GRANT ALL ON FUNCTION "public"."find_unassociated_messages"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."find_unassociated_messages"() TO "service_role";



GRANT ALL ON FUNCTION "public"."fix_existing_companies"() TO "anon";
GRANT ALL ON FUNCTION "public"."fix_existing_companies"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."fix_existing_companies"() TO "service_role";



GRANT ALL ON FUNCTION "public"."format_invitation_email_data"("p_invitation_id" "uuid", "p_token" "text", "p_company_name" "text", "p_inviter_email" "text", "p_role" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."format_invitation_email_data"("p_invitation_id" "uuid", "p_token" "text", "p_company_name" "text", "p_inviter_email" "text", "p_role" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."format_invitation_email_data"("p_invitation_id" "uuid", "p_token" "text", "p_company_name" "text", "p_inviter_email" "text", "p_role" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."generate_invitation_link"("invitation_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."generate_invitation_link"("invitation_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."generate_invitation_link"("invitation_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."generate_invitation_token"() TO "anon";
GRANT ALL ON FUNCTION "public"."generate_invitation_token"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."generate_invitation_token"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_company_invitation"("p_invitation_id" "uuid", "p_token" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_company_invitation"("p_invitation_id" "uuid", "p_token" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_company_invitation"("p_invitation_id" "uuid", "p_token" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_company_invitations"("p_company_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_company_invitations"("p_company_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_company_invitations"("p_company_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_company_unread_count"("company_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_company_unread_count"("company_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_company_unread_count"("company_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_invitation_by_token"("p_invitation_id" "uuid", "p_token" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_invitation_by_token"("p_invitation_id" "uuid", "p_token" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_invitation_by_token"("p_invitation_id" "uuid", "p_token" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_invitation_details"("p_invitation_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_invitation_details"("p_invitation_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_invitation_details"("p_invitation_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_invitation_url"("p_invitation_id" "uuid", "p_base_url" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_invitation_url"("p_invitation_id" "uuid", "p_base_url" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_invitation_url"("p_invitation_id" "uuid", "p_base_url" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_my_invitations"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_my_invitations"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_invitations"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_table_columns"("p_table_name" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_table_columns"("p_table_name" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_table_columns"("p_table_name" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_email_by_id"("user_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_email_by_id"("user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_email_by_id"("user_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_emails"("user_ids" "uuid"[]) TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_emails"("user_ids" "uuid"[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_emails"("user_ids" "uuid"[]) TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_accum"(double precision[], "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_accum"(double precision[], "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_accum"(double precision[], "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_accum"(double precision[], "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_add"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_add"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_add"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_add"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_avg"(double precision[]) TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_avg"(double precision[]) TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_avg"(double precision[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_avg"(double precision[]) TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_cmp"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_cmp"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_cmp"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_cmp"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_combine"(double precision[], double precision[]) TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_combine"(double precision[], double precision[]) TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_combine"(double precision[], double precision[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_combine"(double precision[], double precision[]) TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_concat"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_concat"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_concat"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_concat"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_eq"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_eq"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_eq"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_eq"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_ge"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_ge"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_ge"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_ge"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_gt"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_gt"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_gt"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_gt"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_l2_squared_distance"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_l2_squared_distance"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_l2_squared_distance"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_l2_squared_distance"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_le"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_le"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_le"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_le"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_lt"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_lt"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_lt"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_lt"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_mul"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_mul"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_mul"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_mul"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_ne"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_ne"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_ne"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_ne"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_negative_inner_product"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_negative_inner_product"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_negative_inner_product"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_negative_inner_product"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_spherical_distance"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_spherical_distance"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_spherical_distance"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_spherical_distance"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."halfvec_sub"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."halfvec_sub"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."halfvec_sub"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."halfvec_sub"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."hamming_distance"(bit, bit) TO "postgres";
GRANT ALL ON FUNCTION "public"."hamming_distance"(bit, bit) TO "anon";
GRANT ALL ON FUNCTION "public"."hamming_distance"(bit, bit) TO "authenticated";
GRANT ALL ON FUNCTION "public"."hamming_distance"(bit, bit) TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_invitation"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_invitation"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_invitation"() TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_webhook_message"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_webhook_message"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_webhook_message"() TO "service_role";



GRANT ALL ON FUNCTION "public"."hnsw_bit_support"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."hnsw_bit_support"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."hnsw_bit_support"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."hnsw_bit_support"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."hnsw_halfvec_support"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."hnsw_halfvec_support"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."hnsw_halfvec_support"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."hnsw_halfvec_support"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."hnsw_sparsevec_support"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."hnsw_sparsevec_support"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."hnsw_sparsevec_support"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."hnsw_sparsevec_support"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."hnswhandler"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."hnswhandler"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."hnswhandler"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."hnswhandler"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."http"("request" "public"."http_request") TO "postgres";
GRANT ALL ON FUNCTION "public"."http"("request" "public"."http_request") TO "anon";
GRANT ALL ON FUNCTION "public"."http"("request" "public"."http_request") TO "authenticated";
GRANT ALL ON FUNCTION "public"."http"("request" "public"."http_request") TO "service_role";



GRANT ALL ON FUNCTION "public"."http_delete"("uri" character varying) TO "postgres";
GRANT ALL ON FUNCTION "public"."http_delete"("uri" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."http_delete"("uri" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."http_delete"("uri" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."http_delete"("uri" character varying, "content" character varying, "content_type" character varying) TO "postgres";
GRANT ALL ON FUNCTION "public"."http_delete"("uri" character varying, "content" character varying, "content_type" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."http_delete"("uri" character varying, "content" character varying, "content_type" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."http_delete"("uri" character varying, "content" character varying, "content_type" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."http_get"("uri" character varying) TO "postgres";
GRANT ALL ON FUNCTION "public"."http_get"("uri" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."http_get"("uri" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."http_get"("uri" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."http_get"("uri" character varying, "data" "jsonb") TO "postgres";
GRANT ALL ON FUNCTION "public"."http_get"("uri" character varying, "data" "jsonb") TO "anon";
GRANT ALL ON FUNCTION "public"."http_get"("uri" character varying, "data" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."http_get"("uri" character varying, "data" "jsonb") TO "service_role";



GRANT ALL ON FUNCTION "public"."http_head"("uri" character varying) TO "postgres";
GRANT ALL ON FUNCTION "public"."http_head"("uri" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."http_head"("uri" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."http_head"("uri" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."http_header"("field" character varying, "value" character varying) TO "postgres";
GRANT ALL ON FUNCTION "public"."http_header"("field" character varying, "value" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."http_header"("field" character varying, "value" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."http_header"("field" character varying, "value" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."http_list_curlopt"() TO "postgres";
GRANT ALL ON FUNCTION "public"."http_list_curlopt"() TO "anon";
GRANT ALL ON FUNCTION "public"."http_list_curlopt"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."http_list_curlopt"() TO "service_role";



GRANT ALL ON FUNCTION "public"."http_patch"("uri" character varying, "content" character varying, "content_type" character varying) TO "postgres";
GRANT ALL ON FUNCTION "public"."http_patch"("uri" character varying, "content" character varying, "content_type" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."http_patch"("uri" character varying, "content" character varying, "content_type" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."http_patch"("uri" character varying, "content" character varying, "content_type" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."http_post"("uri" character varying, "data" "jsonb") TO "postgres";
GRANT ALL ON FUNCTION "public"."http_post"("uri" character varying, "data" "jsonb") TO "anon";
GRANT ALL ON FUNCTION "public"."http_post"("uri" character varying, "data" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."http_post"("uri" character varying, "data" "jsonb") TO "service_role";



GRANT ALL ON FUNCTION "public"."http_post"("uri" character varying, "content" character varying, "content_type" character varying) TO "postgres";
GRANT ALL ON FUNCTION "public"."http_post"("uri" character varying, "content" character varying, "content_type" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."http_post"("uri" character varying, "content" character varying, "content_type" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."http_post"("uri" character varying, "content" character varying, "content_type" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."http_put"("uri" character varying, "content" character varying, "content_type" character varying) TO "postgres";
GRANT ALL ON FUNCTION "public"."http_put"("uri" character varying, "content" character varying, "content_type" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."http_put"("uri" character varying, "content" character varying, "content_type" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."http_put"("uri" character varying, "content" character varying, "content_type" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."http_reset_curlopt"() TO "postgres";
GRANT ALL ON FUNCTION "public"."http_reset_curlopt"() TO "anon";
GRANT ALL ON FUNCTION "public"."http_reset_curlopt"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."http_reset_curlopt"() TO "service_role";



GRANT ALL ON FUNCTION "public"."http_set_curlopt"("curlopt" character varying, "value" character varying) TO "postgres";
GRANT ALL ON FUNCTION "public"."http_set_curlopt"("curlopt" character varying, "value" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."http_set_curlopt"("curlopt" character varying, "value" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."http_set_curlopt"("curlopt" character varying, "value" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."inner_product"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."inner_product"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."inner_product"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."inner_product"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."inner_product"("public"."sparsevec", "public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."inner_product"("public"."sparsevec", "public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."inner_product"("public"."sparsevec", "public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."inner_product"("public"."sparsevec", "public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."inner_product"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."inner_product"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."inner_product"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."inner_product"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."is_meeting_time_available"("p_company_id" "uuid", "p_meeting_time" timestamp with time zone, "p_duration" integer, "p_exclude_meeting_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."is_meeting_time_available"("p_company_id" "uuid", "p_meeting_time" timestamp with time zone, "p_duration" integer, "p_exclude_meeting_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_meeting_time_available"("p_company_id" "uuid", "p_meeting_time" timestamp with time zone, "p_duration" integer, "p_exclude_meeting_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."ivfflat_bit_support"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."ivfflat_bit_support"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."ivfflat_bit_support"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."ivfflat_bit_support"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."ivfflat_halfvec_support"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."ivfflat_halfvec_support"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."ivfflat_halfvec_support"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."ivfflat_halfvec_support"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."ivfflathandler"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."ivfflathandler"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."ivfflathandler"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."ivfflathandler"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."jaccard_distance"(bit, bit) TO "postgres";
GRANT ALL ON FUNCTION "public"."jaccard_distance"(bit, bit) TO "anon";
GRANT ALL ON FUNCTION "public"."jaccard_distance"(bit, bit) TO "authenticated";
GRANT ALL ON FUNCTION "public"."jaccard_distance"(bit, bit) TO "service_role";



GRANT ALL ON FUNCTION "public"."l1_distance"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."l1_distance"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."l1_distance"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."l1_distance"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."l1_distance"("public"."sparsevec", "public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."l1_distance"("public"."sparsevec", "public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."l1_distance"("public"."sparsevec", "public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."l1_distance"("public"."sparsevec", "public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."l1_distance"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."l1_distance"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."l1_distance"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."l1_distance"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."l2_distance"("public"."halfvec", "public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."l2_distance"("public"."halfvec", "public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."l2_distance"("public"."halfvec", "public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."l2_distance"("public"."halfvec", "public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."l2_distance"("public"."sparsevec", "public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."l2_distance"("public"."sparsevec", "public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."l2_distance"("public"."sparsevec", "public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."l2_distance"("public"."sparsevec", "public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."l2_distance"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."l2_distance"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."l2_distance"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."l2_distance"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."l2_norm"("public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."l2_norm"("public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."l2_norm"("public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."l2_norm"("public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."l2_norm"("public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."l2_norm"("public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."l2_norm"("public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."l2_norm"("public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."l2_normalize"("public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."l2_normalize"("public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."l2_normalize"("public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."l2_normalize"("public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."l2_normalize"("public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."l2_normalize"("public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."l2_normalize"("public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."l2_normalize"("public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."l2_normalize"("public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."l2_normalize"("public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."l2_normalize"("public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."l2_normalize"("public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."match_company_knowledge"("query_embedding" "public"."vector", "company_id" "uuid", "match_threshold" double precision, "match_count" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."match_company_knowledge"("query_embedding" "public"."vector", "company_id" "uuid", "match_threshold" double precision, "match_count" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."match_company_knowledge"("query_embedding" "public"."vector", "company_id" "uuid", "match_threshold" double precision, "match_count" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."merge_duplicate_clients"() TO "anon";
GRANT ALL ON FUNCTION "public"."merge_duplicate_clients"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."merge_duplicate_clients"() TO "service_role";



GRANT ALL ON FUNCTION "public"."normalize_phone_number"("phone" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."normalize_phone_number"("phone" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."normalize_phone_number"("phone" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."process_company_invitation"("p_invitation_id" "uuid", "p_token" "text", "p_action" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."process_company_invitation"("p_invitation_id" "uuid", "p_token" "text", "p_action" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."process_company_invitation"("p_invitation_id" "uuid", "p_token" "text", "p_action" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."process_invitation_email"() TO "anon";
GRANT ALL ON FUNCTION "public"."process_invitation_email"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."process_invitation_email"() TO "service_role";



GRANT ALL ON FUNCTION "public"."refresh_all_unread_counts"() TO "anon";
GRANT ALL ON FUNCTION "public"."refresh_all_unread_counts"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."refresh_all_unread_counts"() TO "service_role";



GRANT ALL ON FUNCTION "public"."reject_company_invitation"("p_invitation_id" "uuid", "p_token" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."reject_company_invitation"("p_invitation_id" "uuid", "p_token" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."reject_company_invitation"("p_invitation_id" "uuid", "p_token" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."repair_company_owners"() TO "anon";
GRANT ALL ON FUNCTION "public"."repair_company_owners"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."repair_company_owners"() TO "service_role";



GRANT ALL ON FUNCTION "public"."safe_create_company_membership"("p_company_id" "uuid", "p_user_id" "uuid", "p_role" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."safe_create_company_membership"("p_company_id" "uuid", "p_user_id" "uuid", "p_role" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."safe_create_company_membership"("p_company_id" "uuid", "p_user_id" "uuid", "p_role" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."send_company_invitation"("p_company_id" "uuid", "p_email" "text", "p_role" "text", "p_message" "text", "p_base_url" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."send_company_invitation"("p_company_id" "uuid", "p_email" "text", "p_role" "text", "p_message" "text", "p_base_url" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."send_company_invitation"("p_company_id" "uuid", "p_email" "text", "p_role" "text", "p_message" "text", "p_base_url" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."send_email"("p_to" "text", "p_subject" "text", "p_html_body" "text", "p_text_body" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."send_email"("p_to" "text", "p_subject" "text", "p_html_body" "text", "p_text_body" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."send_email"("p_to" "text", "p_subject" "text", "p_html_body" "text", "p_text_body" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."send_email_via_db"("p_to" "text", "p_subject" "text", "p_html_content" "text", "p_from_name" "text", "p_from_email" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."send_email_via_db"("p_to" "text", "p_subject" "text", "p_html_content" "text", "p_from_name" "text", "p_from_email" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."send_email_via_db"("p_to" "text", "p_subject" "text", "p_html_content" "text", "p_from_name" "text", "p_from_email" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."send_invitation_email"("p_email" "text", "p_company_id" "uuid", "p_company_name" "text", "p_inviter_email" "text", "p_invitation_id" "uuid", "p_token" "uuid", "p_role" "text", "p_message" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."send_invitation_email"("p_email" "text", "p_company_id" "uuid", "p_company_name" "text", "p_inviter_email" "text", "p_invitation_id" "uuid", "p_token" "uuid", "p_role" "text", "p_message" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."send_invitation_email"("p_email" "text", "p_company_id" "uuid", "p_company_name" "text", "p_inviter_email" "text", "p_invitation_id" "uuid", "p_token" "uuid", "p_role" "text", "p_message" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."send_message_with_activity"("p_company_id" "uuid", "p_client_id" "uuid", "p_user_id" "uuid", "p_content" "text", "p_direction" "text", "p_activity_type" "text", "p_activity_title" "text", "p_activity_description" "text", "p_reference_id" "uuid", "p_reference_type" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."send_message_with_activity"("p_company_id" "uuid", "p_client_id" "uuid", "p_user_id" "uuid", "p_content" "text", "p_direction" "text", "p_activity_type" "text", "p_activity_title" "text", "p_activity_description" "text", "p_reference_id" "uuid", "p_reference_type" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."send_message_with_activity"("p_company_id" "uuid", "p_client_id" "uuid", "p_user_id" "uuid", "p_content" "text", "p_direction" "text", "p_activity_type" "text", "p_activity_title" "text", "p_activity_description" "text", "p_reference_id" "uuid", "p_reference_type" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."set_activity_action_if_null"() TO "anon";
GRANT ALL ON FUNCTION "public"."set_activity_action_if_null"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."set_activity_action_if_null"() TO "service_role";



GRANT ALL ON FUNCTION "public"."set_invitation_token"() TO "anon";
GRANT ALL ON FUNCTION "public"."set_invitation_token"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."set_invitation_token"() TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_cmp"("public"."sparsevec", "public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_cmp"("public"."sparsevec", "public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_cmp"("public"."sparsevec", "public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_cmp"("public"."sparsevec", "public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_eq"("public"."sparsevec", "public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_eq"("public"."sparsevec", "public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_eq"("public"."sparsevec", "public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_eq"("public"."sparsevec", "public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_ge"("public"."sparsevec", "public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_ge"("public"."sparsevec", "public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_ge"("public"."sparsevec", "public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_ge"("public"."sparsevec", "public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_gt"("public"."sparsevec", "public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_gt"("public"."sparsevec", "public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_gt"("public"."sparsevec", "public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_gt"("public"."sparsevec", "public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_l2_squared_distance"("public"."sparsevec", "public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_l2_squared_distance"("public"."sparsevec", "public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_l2_squared_distance"("public"."sparsevec", "public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_l2_squared_distance"("public"."sparsevec", "public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_le"("public"."sparsevec", "public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_le"("public"."sparsevec", "public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_le"("public"."sparsevec", "public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_le"("public"."sparsevec", "public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_lt"("public"."sparsevec", "public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_lt"("public"."sparsevec", "public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_lt"("public"."sparsevec", "public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_lt"("public"."sparsevec", "public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_ne"("public"."sparsevec", "public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_ne"("public"."sparsevec", "public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_ne"("public"."sparsevec", "public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_ne"("public"."sparsevec", "public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."sparsevec_negative_inner_product"("public"."sparsevec", "public"."sparsevec") TO "postgres";
GRANT ALL ON FUNCTION "public"."sparsevec_negative_inner_product"("public"."sparsevec", "public"."sparsevec") TO "anon";
GRANT ALL ON FUNCTION "public"."sparsevec_negative_inner_product"("public"."sparsevec", "public"."sparsevec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sparsevec_negative_inner_product"("public"."sparsevec", "public"."sparsevec") TO "service_role";



GRANT ALL ON FUNCTION "public"."subvector"("public"."halfvec", integer, integer) TO "postgres";
GRANT ALL ON FUNCTION "public"."subvector"("public"."halfvec", integer, integer) TO "anon";
GRANT ALL ON FUNCTION "public"."subvector"("public"."halfvec", integer, integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."subvector"("public"."halfvec", integer, integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."subvector"("public"."vector", integer, integer) TO "postgres";
GRANT ALL ON FUNCTION "public"."subvector"("public"."vector", integer, integer) TO "anon";
GRANT ALL ON FUNCTION "public"."subvector"("public"."vector", integer, integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."subvector"("public"."vector", integer, integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."text_to_bytea"("data" "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."text_to_bytea"("data" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."text_to_bytea"("data" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."text_to_bytea"("data" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."update_call_logs_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_call_logs_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_call_logs_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_client_unread_count"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_client_unread_count"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_client_unread_count"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_client_unread_count_manual"("client_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."update_client_unread_count_manual"("client_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_client_unread_count_manual"("client_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."update_company_twilio_number"("p_company_id" "uuid", "p_twilio_phone_number" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."update_company_twilio_number"("p_company_id" "uuid", "p_twilio_phone_number" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_company_twilio_number"("p_company_id" "uuid", "p_twilio_phone_number" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."update_normalized_phone"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_normalized_phone"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_normalized_phone"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "service_role";



GRANT ALL ON FUNCTION "public"."urlencode"("string" "bytea") TO "postgres";
GRANT ALL ON FUNCTION "public"."urlencode"("string" "bytea") TO "anon";
GRANT ALL ON FUNCTION "public"."urlencode"("string" "bytea") TO "authenticated";
GRANT ALL ON FUNCTION "public"."urlencode"("string" "bytea") TO "service_role";



GRANT ALL ON FUNCTION "public"."urlencode"("data" "jsonb") TO "postgres";
GRANT ALL ON FUNCTION "public"."urlencode"("data" "jsonb") TO "anon";
GRANT ALL ON FUNCTION "public"."urlencode"("data" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."urlencode"("data" "jsonb") TO "service_role";



GRANT ALL ON FUNCTION "public"."urlencode"("string" character varying) TO "postgres";
GRANT ALL ON FUNCTION "public"."urlencode"("string" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."urlencode"("string" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."urlencode"("string" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_accum"(double precision[], "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_accum"(double precision[], "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_accum"(double precision[], "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_accum"(double precision[], "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_add"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_add"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_add"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_add"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_avg"(double precision[]) TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_avg"(double precision[]) TO "anon";
GRANT ALL ON FUNCTION "public"."vector_avg"(double precision[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_avg"(double precision[]) TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_cmp"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_cmp"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_cmp"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_cmp"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_combine"(double precision[], double precision[]) TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_combine"(double precision[], double precision[]) TO "anon";
GRANT ALL ON FUNCTION "public"."vector_combine"(double precision[], double precision[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_combine"(double precision[], double precision[]) TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_concat"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_concat"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_concat"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_concat"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_dims"("public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_dims"("public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_dims"("public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_dims"("public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_dims"("public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_dims"("public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_dims"("public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_dims"("public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_eq"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_eq"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_eq"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_eq"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_ge"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_ge"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_ge"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_ge"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_gt"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_gt"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_gt"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_gt"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_l2_squared_distance"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_l2_squared_distance"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_l2_squared_distance"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_l2_squared_distance"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_le"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_le"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_le"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_le"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_lt"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_lt"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_lt"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_lt"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_mul"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_mul"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_mul"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_mul"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_ne"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_ne"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_ne"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_ne"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_negative_inner_product"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_negative_inner_product"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_negative_inner_product"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_negative_inner_product"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_norm"("public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_norm"("public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_norm"("public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_norm"("public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_spherical_distance"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_spherical_distance"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_spherical_distance"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_spherical_distance"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."vector_sub"("public"."vector", "public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."vector_sub"("public"."vector", "public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."vector_sub"("public"."vector", "public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vector_sub"("public"."vector", "public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."verify_company"("company_id" "uuid", "company_name" "text", "company_address" "text", "metadata" "jsonb") TO "anon";
GRANT ALL ON FUNCTION "public"."verify_company"("company_id" "uuid", "company_name" "text", "company_address" "text", "metadata" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."verify_company"("company_id" "uuid", "company_name" "text", "company_address" "text", "metadata" "jsonb") TO "service_role";



GRANT ALL ON FUNCTION "public"."avg"("public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."avg"("public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."avg"("public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."avg"("public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."avg"("public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."avg"("public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."avg"("public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."avg"("public"."vector") TO "service_role";



GRANT ALL ON FUNCTION "public"."sum"("public"."halfvec") TO "postgres";
GRANT ALL ON FUNCTION "public"."sum"("public"."halfvec") TO "anon";
GRANT ALL ON FUNCTION "public"."sum"("public"."halfvec") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sum"("public"."halfvec") TO "service_role";



GRANT ALL ON FUNCTION "public"."sum"("public"."vector") TO "postgres";
GRANT ALL ON FUNCTION "public"."sum"("public"."vector") TO "anon";
GRANT ALL ON FUNCTION "public"."sum"("public"."vector") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sum"("public"."vector") TO "service_role";


















GRANT ALL ON TABLE "public"."activities" TO "anon";
GRANT ALL ON TABLE "public"."activities" TO "authenticated";
GRANT ALL ON TABLE "public"."activities" TO "service_role";



GRANT ALL ON TABLE "public"."availability" TO "anon";
GRANT ALL ON TABLE "public"."availability" TO "authenticated";
GRANT ALL ON TABLE "public"."availability" TO "service_role";



GRANT ALL ON TABLE "public"."booking_page_meeting_types" TO "anon";
GRANT ALL ON TABLE "public"."booking_page_meeting_types" TO "authenticated";
GRANT ALL ON TABLE "public"."booking_page_meeting_types" TO "service_role";



GRANT ALL ON TABLE "public"."booking_pages" TO "anon";
GRANT ALL ON TABLE "public"."booking_pages" TO "authenticated";
GRANT ALL ON TABLE "public"."booking_pages" TO "service_role";



GRANT ALL ON TABLE "public"."clients" TO "anon";
GRANT ALL ON TABLE "public"."clients" TO "authenticated";
GRANT ALL ON TABLE "public"."clients" TO "service_role";



GRANT ALL ON TABLE "public"."company_invitations" TO "anon";
GRANT ALL ON TABLE "public"."company_invitations" TO "authenticated";
GRANT ALL ON TABLE "public"."company_invitations" TO "service_role";



GRANT ALL ON TABLE "public"."company_knowledge_embeddings" TO "anon";
GRANT ALL ON TABLE "public"."company_knowledge_embeddings" TO "authenticated";
GRANT ALL ON TABLE "public"."company_knowledge_embeddings" TO "service_role";



GRANT ALL ON SEQUENCE "public"."company_knowledge_embeddings_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."company_knowledge_embeddings_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."company_knowledge_embeddings_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."company_members" TO "anon";
GRANT ALL ON TABLE "public"."company_members" TO "authenticated";
GRANT ALL ON TABLE "public"."company_members" TO "service_role";



GRANT ALL ON TABLE "public"."company_settings" TO "anon";
GRANT ALL ON TABLE "public"."company_settings" TO "authenticated";
GRANT ALL ON TABLE "public"."company_settings" TO "service_role";



GRANT ALL ON TABLE "public"."email_templates" TO "anon";
GRANT ALL ON TABLE "public"."email_templates" TO "authenticated";
GRANT ALL ON TABLE "public"."email_templates" TO "service_role";



GRANT ALL ON TABLE "public"."generator_instances" TO "anon";
GRANT ALL ON TABLE "public"."generator_instances" TO "authenticated";
GRANT ALL ON TABLE "public"."generator_instances" TO "service_role";



GRANT ALL ON TABLE "public"."generators" TO "anon";
GRANT ALL ON TABLE "public"."generators" TO "authenticated";
GRANT ALL ON TABLE "public"."generators" TO "service_role";



GRANT ALL ON TABLE "public"."group_members" TO "anon";
GRANT ALL ON TABLE "public"."group_members" TO "authenticated";
GRANT ALL ON TABLE "public"."group_members" TO "service_role";



GRANT ALL ON TABLE "public"."groups" TO "anon";
GRANT ALL ON TABLE "public"."groups" TO "authenticated";
GRANT ALL ON TABLE "public"."groups" TO "service_role";



GRANT ALL ON TABLE "public"."meeting_participants" TO "anon";
GRANT ALL ON TABLE "public"."meeting_participants" TO "authenticated";
GRANT ALL ON TABLE "public"."meeting_participants" TO "service_role";



GRANT ALL ON TABLE "public"."meeting_types" TO "anon";
GRANT ALL ON TABLE "public"."meeting_types" TO "authenticated";
GRANT ALL ON TABLE "public"."meeting_types" TO "service_role";



GRANT ALL ON TABLE "public"."meetings" TO "anon";
GRANT ALL ON TABLE "public"."meetings" TO "authenticated";
GRANT ALL ON TABLE "public"."meetings" TO "service_role";



GRANT ALL ON TABLE "public"."message_templates" TO "anon";
GRANT ALL ON TABLE "public"."message_templates" TO "authenticated";
GRANT ALL ON TABLE "public"."message_templates" TO "service_role";



GRANT ALL ON TABLE "public"."messages" TO "anon";
GRANT ALL ON TABLE "public"."messages" TO "authenticated";
GRANT ALL ON TABLE "public"."messages" TO "service_role";



GRANT ALL ON TABLE "public"."oauth_tokens" TO "anon";
GRANT ALL ON TABLE "public"."oauth_tokens" TO "authenticated";
GRANT ALL ON TABLE "public"."oauth_tokens" TO "service_role";



GRANT ALL ON TABLE "public"."phone_number_changes" TO "anon";
GRANT ALL ON TABLE "public"."phone_number_changes" TO "authenticated";
GRANT ALL ON TABLE "public"."phone_number_changes" TO "service_role";



GRANT ALL ON TABLE "public"."push_tokens" TO "anon";
GRANT ALL ON TABLE "public"."push_tokens" TO "authenticated";
GRANT ALL ON TABLE "public"."push_tokens" TO "service_role";



GRANT ALL ON TABLE "public"."scheduling_providers" TO "anon";
GRANT ALL ON TABLE "public"."scheduling_providers" TO "authenticated";
GRANT ALL ON TABLE "public"."scheduling_providers" TO "service_role";



GRANT ALL ON TABLE "public"."subscriptions" TO "anon";
GRANT ALL ON TABLE "public"."subscriptions" TO "authenticated";
GRANT ALL ON TABLE "public"."subscriptions" TO "service_role";



GRANT ALL ON TABLE "public"."unavailable_dates" TO "anon";
GRANT ALL ON TABLE "public"."unavailable_dates" TO "authenticated";
GRANT ALL ON TABLE "public"."unavailable_dates" TO "service_role";



GRANT ALL ON TABLE "public"."unknown_conversations" TO "anon";
GRANT ALL ON TABLE "public"."unknown_conversations" TO "authenticated";
GRANT ALL ON TABLE "public"."unknown_conversations" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "service_role";






























RESET ALL;
