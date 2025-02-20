-- Drop existing policy
drop policy if exists "Users can manage their generator instances" on generator_instances;

-- Create separate policies for each operation
create policy "Users can view generator instances"
  on generator_instances
  for select
  using (
    exists (
      select 1 from generators g
      where g.id = generator_instances.generator_id
      and g.company_id = (auth.jwt()->>'company_id')::uuid
    )
  );

create policy "Users can insert generator instances"
  on generator_instances
  for insert
  with check (
    exists (
      select 1 from generators g
      where g.id = generator_instances.generator_id
      and g.company_id = (auth.jwt()->>'company_id')::uuid
    )
  );

create policy "Users can update generator instances"
  on generator_instances
  for update
  using (
    exists (
      select 1 from generators g
      where g.id = generator_instances.generator_id
      and g.company_id = (auth.jwt()->>'company_id')::uuid
    )
  );

create policy "Users can delete generator instances"
  on generator_instances
  for delete
  using (
    exists (
      select 1 from generators g
      where g.id = generator_instances.generator_id
      and g.company_id = (auth.jwt()->>'company_id')::uuid
    )
  ); 