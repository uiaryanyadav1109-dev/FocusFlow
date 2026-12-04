-- ==============================================================================
-- FocusFlow Supabase PostgreSQL Schema & Row Level Security (RLS) Policies
-- ==============================================================================

-- 1. Enable UUID Extension
create extension if not exists "uuid-ossp";

-- 2. Profiles Table (Extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  display_name text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- 3. User Settings Table
create table if not exists public.user_settings (
  user_id uuid references auth.users on delete cascade primary key,
  schema_version integer default 2 not null,
  settings_json jsonb not null default '{}'::jsonb,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.user_settings enable row level security;

drop policy if exists "Users can read own settings" on public.user_settings;
create policy "Users can read own settings"
  on public.user_settings for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert or update own settings" on public.user_settings;
create policy "Users can insert or update own settings"
  on public.user_settings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. User Tasks Table
create table if not exists public.tasks (
  id text not null,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  description text,
  priority text default 'medium' not null,
  due_date text,
  estimated_minutes integer default 25 not null,
  actual_minutes integer default 0 not null,
  completed boolean default false not null,
  status text default 'todo' not null,
  subtasks jsonb default '[]'::jsonb not null,
  tag text default 'Deep Work',
  created_at bigint not null,
  completed_at bigint,
  primary key (id, user_id)
);

alter table public.tasks enable row level security;

drop policy if exists "Users can view own tasks" on public.tasks;
create policy "Users can view own tasks"
  on public.tasks for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own tasks" on public.tasks;
create policy "Users can insert own tasks"
  on public.tasks for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own tasks" on public.tasks;
create policy "Users can update own tasks"
  on public.tasks for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own tasks" on public.tasks;
create policy "Users can delete own tasks"
  on public.tasks for delete
  using (auth.uid() = user_id);

-- 5. Focus Sessions & History Table
create table if not exists public.session_records (
  id text not null,
  user_id uuid references auth.users on delete cascade not null,
  goal text not null,
  tag text not null,
  sensitivity text not null,
  mode text,
  profile_id text,
  started_at bigint not null,
  ended_at bigint not null,
  planned_ms bigint not null,
  focused_ms bigint not null,
  completed boolean default false not null,
  nudges_shown integer default 0 not null,
  nudges_heeded integer default 0 not null,
  saved_ms bigint default 0 not null,
  tasks jsonb default '[]'::jsonb,
  scratchpad text,
  scratchpad_items jsonb default '[]'::jsonb,
  notes text,
  primary key (id, user_id)
);

alter table public.session_records enable row level security;

drop policy if exists "Users can view own session records" on public.session_records;
create policy "Users can view own session records"
  on public.session_records for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own session records" on public.session_records;
create policy "Users can insert own session records"
  on public.session_records for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own session records" on public.session_records;
create policy "Users can update own session records"
  on public.session_records for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own session records" on public.session_records;
create policy "Users can delete own session records"
  on public.session_records for delete
  using (auth.uid() = user_id);

-- 6. XP Ledger Table
create table if not exists public.xp_ledger (
  id text not null,
  user_id uuid references auth.users on delete cascade not null,
  timestamp bigint not null,
  amount integer not null,
  reason text not null,
  source_session_id text,
  primary key (id, user_id)
);

alter table public.xp_ledger enable row level security;

drop policy if exists "Users can view own xp ledger" on public.xp_ledger;
create policy "Users can view own xp ledger"
  on public.xp_ledger for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own xp transactions" on public.xp_ledger;
create policy "Users can insert own xp transactions"
  on public.xp_ledger for insert
  with check (auth.uid() = user_id);

-- 7. Unlocked Achievements Table
create table if not exists public.user_achievements (
  id text not null,
  user_id uuid references auth.users on delete cascade not null,
  unlocked_at bigint not null,
  primary key (id, user_id)
);

alter table public.user_achievements enable row level security;

drop policy if exists "Users can view own achievements" on public.user_achievements;
create policy "Users can view own achievements"
  on public.user_achievements for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own achievements" on public.user_achievements;
create policy "Users can insert own achievements"
  on public.user_achievements for insert
  with check (auth.uid() = user_id);

-- 8. Auto-create Profile Trigger on User Signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
