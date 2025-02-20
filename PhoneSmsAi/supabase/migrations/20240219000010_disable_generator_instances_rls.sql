-- Drop all policies
drop policy if exists "Users can view generator instances" on generator_instances;
drop policy if exists "Users can insert generator instances" on generator_instances;
drop policy if exists "Users can update generator instances" on generator_instances;
drop policy if exists "Users can delete generator instances" on generator_instances;
drop policy if exists "Users can manage their generator instances" on generator_instances;

-- Disable RLS
alter table generator_instances disable row level security; 