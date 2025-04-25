-- Add missing columns to call_logs table
ALTER TABLE call_logs 
ADD COLUMN IF NOT EXISTS direction TEXT CHECK (direction IN ('inbound', 'outbound')),
ADD COLUMN IF NOT EXISTS ended_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS answered_at TIMESTAMP WITH TIME ZONE;

-- Update the comment for new columns
COMMENT ON COLUMN call_logs.direction IS 'The direction of the call (inbound or outbound)';
COMMENT ON COLUMN call_logs.ended_at IS 'When the call ended';
COMMENT ON COLUMN call_logs.answered_at IS 'When the call was answered'; 