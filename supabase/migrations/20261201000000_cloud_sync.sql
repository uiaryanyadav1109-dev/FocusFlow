-- ==============================================================================
-- FocusFlow Cloud Sync & Complete RLS Security Migration
-- ==============================================================================

-- 1. Add missing INSERT policy on profiles so users can create their own profile
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- 2. Add DELETE policies on xp_ledger and user_achievements for full account deletion
drop policy if exists "Users can delete own xp ledger" on public.xp_ledger;
create policy "Users can delete own xp ledger"
  on public.xp_ledger for delete
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own achievements" on public.user_achievements;
create policy "Users can delete own achievements"
  on public.user_achievements for delete
  using (auth.uid() = user_id);

-- 3. Unified Cross-Device Workspace Snapshots (habits, journal, projects, blocks, etc.)
create table if not exists public.user_workspace_snapshots (
  user_id uuid references auth.users on delete cascade primary key,
  schema_version integer default 2 not null,
  snapshot_json jsonb not null default '{}'::jsonb,
  updated_at bigint not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.user_workspace_snapshots enable row level security;

drop policy if exists "Users can view own workspace snapshot" on public.user_workspace_snapshots;
create policy "Users can view own workspace snapshot"
  on public.user_workspace_snapshots for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own workspace snapshot" on public.user_workspace_snapshots;
create policy "Users can insert own workspace snapshot"
  on public.user_workspace_snapshots for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own workspace snapshot" on public.user_workspace_snapshots;
create policy "Users can update own workspace snapshot"
  on public.user_workspace_snapshots for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own workspace snapshot" on public.user_workspace_snapshots;
create policy "Users can delete own workspace snapshot"
  on public.user_workspace_snapshots for delete
  using (auth.uid() = user_id);

-- 4. Ensure authenticated role has table-level permissions alongside RLS
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles,
  public.user_settings,
  public.tasks,
  public.session_records,
  public.xp_ledger,
  public.user_achievements,
  public.user_workspace_snapshots
to authenticated;
