-- Add client_ids array to generators if it doesn't exist
alter table generators add column if not exists client_ids uuid[] default '{}'; 