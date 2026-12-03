-- ==============================================================================
-- FocusFlow Indexes, Audio Preferences & Google OAuth Profile Trigger Hardening
-- Non-destructive migration preserving all existing user records.
-- ==============================================================================

-- 1. Performance Indexes for User-Scoped Queries
create index if not exists idx_tasks_user_id
  on public.tasks (user_id);

create index if not exists idx_session_records_user_started
  on public.session_records (user_id, started_at desc);

create index if not exists idx_xp_ledger_user_ts
  on public.xp_ledger (user_id, timestamp desc);

create index if not exists idx_user_achievements_user
  on public.user_achievements (user_id);

-- 2. Audio Preferences Column on user_settings
alter table public.user_settings
  add column if not exists audio_prefs jsonb not null default '{}'::jsonb;

-- 3. Preserve/Populate Google OAuth display_name and avatar_url on New Signups
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, display_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data->>'display_name',
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(new.email, '@', 1)
    ),
    coalesce(
      new.raw_user_meta_data->>'avatar_url',
      new.raw_user_meta_data->>'picture'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;
