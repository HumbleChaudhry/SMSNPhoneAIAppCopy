-- Add chat_theme JSONB column to clients table
ALTER TABLE clients 
ADD COLUMN IF NOT EXISTS chat_theme JSONB DEFAULT jsonb_build_object(
  'headerBackground', '#007AFF',
  'bubbleOutgoing', '#007AFF',
  'textOutgoing', '#FFFFFF',
  'bubbleIncoming', '#E9E9EB',
  'textIncoming', '#000000',
  'background', '#FFFFFF'
);

-- Add an index for better performance when querying chat_theme
CREATE INDEX IF NOT EXISTS idx_clients_chat_theme ON clients USING gin (chat_theme);

-- Add type safety by creating a check constraint
ALTER TABLE clients 
ADD CONSTRAINT chat_theme_structure CHECK (
  jsonb_typeof(chat_theme) = 'object' 
  AND (chat_theme ? 'headerBackground')
  AND (chat_theme ? 'bubbleOutgoing')
  AND (chat_theme ? 'textOutgoing')
  AND (chat_theme ? 'bubbleIncoming')
  AND (chat_theme ? 'textIncoming')
  AND (chat_theme ? 'background')
); 