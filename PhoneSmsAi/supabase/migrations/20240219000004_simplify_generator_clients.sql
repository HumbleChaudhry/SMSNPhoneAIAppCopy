-- Drop the junction table
drop table if exists generator_clients;

-- Add client_ids array to generators
alter table generators add column if not exists client_ids uuid[] default '{}'; 