-- Add message_id column to messages table
alter table messages 
add column if not exists message_id text;

-- Add index to improve lookup performance
create index if not exists messages_message_id_idx 
on messages(message_id);

-- Add comment to document the column
comment on column messages.message_id is 'Twilio message ID for tracking delivery status';

-- Add theme customization columns to clients table
alter table clients
add column if not exists chat_theme jsonb default '{
  "bubbleOutgoing": "#007AFF",
  "bubbleIncoming": "#E9E9EB",
  "textOutgoing": "#FFFFFF",
  "textIncoming": "#000000",
  "background": "#FFFFFF"
}'::jsonb;

comment on column clients.chat_theme is 'Customizable chat appearance settings for each client'; 