-- Add company_id to generator_instances
alter table generator_instances 
add column if not exists company_id uuid references companies(id);

-- Update existing rows
update generator_instances
set company_id = (
  select company_id 
  from generators 
  where generators.id = generator_instances.generator_id
);

-- Make it required
alter table generator_instances 
alter column company_id set not null;

-- Update RLS policies to use local company_id
drop policy if exists "Users can insert generator instances" on generator_instances;
create policy "Users can insert generator instances"
  on generator_instances
  for insert
  with check (
    company_id = (auth.jwt()->>'company_id')::uuid
  ); 