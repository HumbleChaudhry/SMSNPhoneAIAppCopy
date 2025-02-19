-- Create junction table for generators and clients
create table if not exists generator_clients (
  id uuid default uuid_generate_v4() primary key,
  generator_id uuid references generators(id) on delete cascade,
  client_id uuid references clients(id) on delete cascade,
  created_at timestamptz default now(),
  unique(generator_id, client_id)
);

-- Add RLS policies
alter table generator_clients enable row level security;

create policy "Users can view generator_clients for their company"
  on generator_clients for select
  using (
    exists (
      select 1 from generators g
      join clients c on c.id = generator_clients.client_id
      where g.id = generator_clients.generator_id
      and g.company_id = (auth.jwt()->>'company_id')::uuid
    )
  );

create policy "Users can insert generator_clients for their company"
  on generator_clients for insert
  with check (
    exists (
      select 1 from generators g
      join clients c on c.id = generator_clients.client_id
      where g.id = generator_clients.generator_id
      and g.company_id = (auth.jwt()->>'company_id')::uuid
    )
  );

create policy "Users can delete generator_clients for their company"
  on generator_clients for delete
  using (
    exists (
      select 1 from generators g
      join clients c on c.id = generator_clients.client_id
      where g.id = generator_clients.generator_id
      and g.company_id = (auth.jwt()->>'company_id')::uuid
    )
  ); 