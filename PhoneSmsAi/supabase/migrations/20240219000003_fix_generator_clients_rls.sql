-- Drop existing policies
drop policy if exists "Users can insert generator_clients for their company" on generator_clients;
drop policy if exists "Users can view generator_clients for their company" on generator_clients;
drop policy if exists "Users can delete generator_clients for their company" on generator_clients;

-- Create new policies with correct company check
create policy "Users can insert generator_clients for their company"
  on generator_clients for insert
  with check (
    exists (
      select 1 from generators g
      where g.id = generator_clients.generator_id
      and g.company_id = (auth.jwt()->>'company_id')::uuid
    )
  );

create policy "Users can view generator_clients for their company"
  on generator_clients for select
  using (
    exists (
      select 1 from generators g
      where g.id = generator_clients.generator_id
      and g.company_id = (auth.jwt()->>'company_id')::uuid
    )
  );

create policy "Users can delete generator_clients for their company"
  on generator_clients for delete
  using (
    exists (
      select 1 from generators g
      where g.id = generator_clients.generator_id
      and g.company_id = (auth.jwt()->>'company_id')::uuid
    )
  ); 