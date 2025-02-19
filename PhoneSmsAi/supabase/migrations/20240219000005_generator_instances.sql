-- Create generator instances table for client-specific settings
create table generator_instances (
  id uuid default uuid_generate_v4() primary key,
  generator_id uuid references generators(id) on delete cascade,
  client_id uuid references clients(id) on delete cascade,
  is_active boolean default true,
  last_run timestamptz,
  frequency interval default '1 month',
  settings jsonb default '{}',
  created_at timestamptz default now(),
  unique(generator_id, client_id)
);

-- Add RLS policies
alter table generator_instances enable row level security;

create policy "Users can manage their generator instances"
  on generator_instances
  using (
    exists (
      select 1 from generators g
      where g.id = generator_instances.generator_id
      and g.company_id = (auth.jwt()->>'company_id')::uuid
    )
  );

-- Create groups table
create table groups (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  company_id uuid references companies(id) on delete cascade,
  created_at timestamptz default now()
);

-- Create group members junction table
create table group_members (
  group_id uuid references groups(id) on delete cascade,
  client_id uuid references clients(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (group_id, client_id)
);

-- Add RLS policies for groups
alter table groups enable row level security;
alter table group_members enable row level security;

create policy "Users can manage their groups"
  on groups
  using (company_id = (auth.jwt()->>'company_id')::uuid);

create policy "Users can manage their group members"
  on group_members
  using (
    exists (
      select 1 from groups g
      where g.id = group_members.group_id
      and g.company_id = (auth.jwt()->>'company_id')::uuid
    )
  );

-- DO NOT remove client_ids from generators table
-- alter table generators drop column if exists client_ids; 