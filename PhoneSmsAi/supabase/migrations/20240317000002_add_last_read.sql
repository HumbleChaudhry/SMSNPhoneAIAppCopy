-- Add last_read_at column to clients table
ALTER TABLE clients ADD COLUMN last_read_at TIMESTAMP WITH TIME ZONE; 