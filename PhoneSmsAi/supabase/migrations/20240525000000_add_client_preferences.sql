-- Add explicit preferences column to clients table if not exists
ALTER TABLE clients
ADD COLUMN IF NOT EXISTS preferences JSONB DEFAULT '{
  "aiAutoResponseEnabled": true,
  "muted": false
}'::jsonb;

-- Update existing rows to ensure they have the aiAutoResponseEnabled property
UPDATE clients
SET preferences = preferences || '{"aiAutoResponseEnabled": true}'::jsonb
WHERE preferences IS NULL OR NOT preferences ? 'aiAutoResponseEnabled';

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_clients_preferences_ai_enabled 
ON clients USING GIN ((preferences->'aiAutoResponseEnabled'));

COMMENT ON COLUMN clients.preferences IS 'Client preferences including AI auto-response and notification settings'; 