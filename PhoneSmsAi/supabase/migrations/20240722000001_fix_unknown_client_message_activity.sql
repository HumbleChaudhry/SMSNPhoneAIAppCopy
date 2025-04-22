-- Migration: Fix missing 'action' for unknown client message activities
-- This migration addresses the error: "null value in column "action" of relation "activities" violates not-null constraint"

-- Update the MessageStore.ts code that creates activities without setting the action field
-- Since we can't modify TypeScript directly, we need to add a trigger or function

-- Create a trigger to auto-fill action when it's NULL
CREATE OR REPLACE FUNCTION set_activity_action_if_null()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS before_insert_activities_set_action ON activities;

-- Create trigger on activities table
CREATE TRIGGER before_insert_activities_set_action
BEFORE INSERT ON activities
FOR EACH ROW
EXECUTE FUNCTION set_activity_action_if_null();

-- Grant permissions
GRANT EXECUTE ON FUNCTION set_activity_action_if_null() TO authenticated;
GRANT EXECUTE ON FUNCTION set_activity_action_if_null() TO anon;

-- Set action value for existing activities that might be missing it
UPDATE activities 
SET action = 
  CASE 
    WHEN activity_type LIKE '%message%' THEN 'send'
    WHEN activity_type LIKE '%client%' THEN 'create'
    WHEN activity_type LIKE '%meeting%' THEN 'schedule'
    ELSE 'perform'
  END
WHERE action IS NULL; 