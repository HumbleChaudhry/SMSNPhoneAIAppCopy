-- Add read_at column to messages table to track when messages were read
ALTER TABLE messages 
ADD COLUMN IF NOT EXISTS read_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Create index for faster querying
CREATE INDEX IF NOT EXISTS idx_messages_read_status 
ON messages(client_id, direction, read_at);

-- Add total_unread_count to companies table to track global unread count
ALTER TABLE companies
ADD COLUMN IF NOT EXISTS total_unread_count INTEGER DEFAULT 0; 