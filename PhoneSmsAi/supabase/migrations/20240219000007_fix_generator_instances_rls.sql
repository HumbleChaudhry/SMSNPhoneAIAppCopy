-- Drop and recreate the policy with insert permission
drop policy if exists "Users can manage their generator instances" on generator_instances;

create policy "Users can manage their generator instances"
  on generator_instances
  for all -- this allows select, insert, update, delete
  using (
    exists (
      select 1 from generators g
      where g.id = generator_instances.generator_id
      and g.company_id = (auth.jwt()->>'company_id')::uuid
    )
  ); 