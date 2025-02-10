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