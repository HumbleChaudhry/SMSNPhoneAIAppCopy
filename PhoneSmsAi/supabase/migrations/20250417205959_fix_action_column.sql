-- Fix missing action column in activities table
-- This migration addresses the error: "column "action" of relation "activities" does not exist"

-- Check if the action column exists and add it if it doesn't
DO $$ 
BEGIN
  -- Check if the column exists
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'activities' 
    AND column_name = 'action'
  ) THEN
    -- Add the column
    ALTER TABLE activities ADD COLUMN action TEXT;
    
    -- Set default values based on activity_type
    UPDATE activities 
    SET action = 
      CASE 
        WHEN activity_type ILIKE '%message%' THEN 'send'
        WHEN activity_type ILIKE '%client%' THEN 'create'
        WHEN activity_type ILIKE '%generator%' THEN 'run'
        ELSE 'perform'
      END
    WHERE action IS NULL;
    
    -- Make it NOT NULL
    ALTER TABLE activities ALTER COLUMN action SET NOT NULL;
    
    RAISE NOTICE 'Added action column to activities table';
  ELSE
    RAISE NOTICE 'Action column already exists';
  END IF;
END $$; 