create table if not exists generators (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  client_id uuid references clients(id) not null,
  prompt text,
  frequency text not null,
  is_active boolean default true,
  last_run timestamp with time zone,
  next_run timestamp with time zone,
  last_message text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Add trigger for updated_at
create trigger set_updated_at
  before update on generators
  for each row
  execute procedure public.set_current_timestamp_updated_at();

-- Add RLS policies
alter table generators enable row level security; 