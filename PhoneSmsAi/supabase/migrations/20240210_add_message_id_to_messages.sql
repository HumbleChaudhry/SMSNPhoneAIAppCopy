-- Add message_id column to messages table
alter table messages 
add column if not exists message_id text;

-- Add an index to improve lookup performance
create index if not exists messages_message_id_idx 
on messages(message_id);

-- Add comment to document the column
comment on column messages.message_id is 'Twilio message ID for tracking delivery status'; 