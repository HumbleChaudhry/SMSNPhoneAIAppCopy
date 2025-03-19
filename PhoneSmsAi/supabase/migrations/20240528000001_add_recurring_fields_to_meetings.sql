-- Add recurring pattern fields directly to the meetings table
ALTER TABLE meetings
ADD COLUMN recurrence_type text,
ADD COLUMN recurrence_interval integer DEFAULT 1;

-- Create an index for improved query performance on recurring meetings
CREATE INDEX idx_meetings_recurrence ON meetings (recurrence_type) WHERE recurrence_type IS NOT NULL;

-- Add is_all_day column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'meetings' AND column_name = 'is_all_day') THEN
        ALTER TABLE meetings ADD COLUMN is_all_day boolean DEFAULT false;
    END IF;
END$$;

-- Add reminder_sent column if it doesn't exist (noticed in the schema)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'meetings' AND column_name = 'reminder_time') THEN
        ALTER TABLE meetings ADD COLUMN reminder_time text;
    END IF;
END$$;

COMMENT ON COLUMN meetings.recurrence_type IS 'Type of recurrence: daily, weekly, monthly, yearly';
COMMENT ON COLUMN meetings.recurrence_interval IS 'Interval for recurrence (e.g., every 2 weeks)';
COMMENT ON COLUMN meetings.is_all_day IS 'Whether this is an all-day meeting';
COMMENT ON COLUMN meetings.reminder_time IS 'When to send a reminder: 10min, 1hr, 1day'; 