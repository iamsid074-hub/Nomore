-- NOMORE: Private Cloud Media Vault — Initial Schema & RLS Policies
-- Run via Supabase CLI (`supabase db push`) or Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Timestamp trigger helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  original_filename text not null,
  storage_key text not null unique,
  thumbnail_key text,
  mime_type text not null,
  media_type text not null check (media_type in ('photo', 'video', 'document')),
  file_size bigint not null check (file_size > 0),
  checksum text,
  width integer,
  height integer,
  duration numeric(10, 2),
  upload_status text not null default 'queued' check (
    upload_status in ('queued', 'preparing', 'uploading', 'verifying', 'completed', 'failed', 'cancelled')
  ),
  idempotency_key text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  description text,
  cover_media_id uuid references public.media(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.album_media (
  album_id uuid not null references public.albums(id) on delete cascade,
  media_id uuid not null references public.media(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (album_id, media_id)
);

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  media_id uuid not null references public.media(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, media_id)
);

create table if not exists public.upload_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  media_id uuid not null references public.media(id) on delete cascade,
  multipart_upload_id text,
  completed_parts jsonb not null default '[]'::jsonb,
  status text not null default 'preparing' check (
    status in ('queued', 'preparing', 'uploading', 'verifying', 'completed', 'failed', 'cancelled')
  ),
  expected_size bigint not null check (expected_size > 0),
  completed_bytes bigint not null default 0 check (completed_bytes >= 0),
  expires_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.storage_usage (
  user_id uuid primary key references auth.users(id) on delete cascade,
  used_bytes bigint not null default 0 check (used_bytes >= 0),
  quota_bytes bigint not null default 5368709120 check (quota_bytes > 0),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.deleted_media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  media_id uuid not null unique references public.media(id) on delete cascade,
  deleted_at timestamptz not null default timezone('utc', now()),
  expires_at timestamptz not null
);

create table if not exists public.cleanup_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  storage_key text not null,
  thumbnail_key text,
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default timezone('utc', now()),
  next_retry_at timestamptz not null default timezone('utc', now())
);

-- ---------------------------------------------------------------------------
-- 3. Indexes & Constraints
-- ---------------------------------------------------------------------------
create unique index if not exists idx_media_user_idempotency
  on public.media (user_id, idempotency_key)
  where idempotency_key is not null;

create index if not exists idx_media_user_active_created
  on public.media (user_id, created_at desc)
  where deleted_at is null and upload_status = 'completed';

create index if not exists idx_media_user_type_created
  on public.media (user_id, media_type, created_at desc)
  where deleted_at is null and upload_status = 'completed';

create index if not exists idx_media_user_checksum
  on public.media (user_id, checksum)
  where checksum is not null and deleted_at is null and upload_status = 'completed';

create index if not exists idx_albums_user_updated
  on public.albums (user_id, updated_at desc);

create index if not exists idx_album_media_media
  on public.album_media (media_id);

create index if not exists idx_favorites_user_created
  on public.favorites (user_id, created_at desc);

create index if not exists idx_upload_sessions_user_status
  on public.upload_sessions (user_id, status, expires_at);

create index if not exists idx_deleted_media_user_expires
  on public.deleted_media (user_id, expires_at);

create index if not exists idx_cleanup_queue_retry
  on public.cleanup_queue (next_retry_at)
  where attempts < 10;

-- ---------------------------------------------------------------------------
-- 4. Triggers
-- ---------------------------------------------------------------------------
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_media_updated_at on public.media;
create trigger trg_media_updated_at
  before update on public.media
  for each row execute function public.set_updated_at();

drop trigger if exists trg_albums_updated_at on public.albums;
create trigger trg_albums_updated_at
  before update on public.albums
  for each row execute function public.set_updated_at();

drop trigger if exists trg_upload_sessions_updated_at on public.upload_sessions;
create trigger trg_upload_sessions_updated_at
  before update on public.upload_sessions
  for each row execute function public.set_updated_at();

drop trigger if exists trg_storage_usage_updated_at on public.storage_usage;
create trigger trg_storage_usage_updated_at
  before update on public.storage_usage
  for each row execute function public.set_updated_at();

-- Auto-create profile and storage_usage row on new auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(new.email, '@', 1)
    ),
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture'
    )
  )
  on conflict (id) do nothing;

  insert into public.storage_usage (user_id, used_bytes, quota_bytes)
  values (new.id, 0, 5368709120)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Reconcile storage usage accurately from completed media (including trashed items,
-- since trashed items still occupy cloud storage until permanently deleted)
create or replace function public.reconcile_storage_usage(p_user_id uuid)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total bigint;
begin
  select coalesce(sum(file_size), 0)::bigint
  into v_total
  from public.media
  where user_id = p_user_id
    and upload_status = 'completed';

  insert into public.storage_usage (user_id, used_bytes)
  values (p_user_id, v_total)
  on conflict (user_id) do update
    set used_bytes = excluded.used_bytes,
        updated_at = timezone('utc', now());

  return v_total;
end;
$$;

-- Restrict reconcile_storage_usage to service_role only (never callable by anon/authenticated)
revoke execute on function public.reconcile_storage_usage(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.media enable row level security;
alter table public.albums enable row level security;
alter table public.album_media enable row level security;
alter table public.favorites enable row level security;
alter table public.upload_sessions enable row level security;
alter table public.storage_usage enable row level security;
alter table public.deleted_media enable row level security;
alter table public.cleanup_queue enable row level security;

-- profiles
create policy "Users can view own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Users can insert own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

-- media
create policy "Users can view own media"
  on public.media for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own media"
  on public.media for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own media"
  on public.media for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own media"
  on public.media for delete to authenticated
  using ((select auth.uid()) = user_id);

-- albums
create policy "Users can view own albums"
  on public.albums for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own albums"
  on public.albums for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own albums"
  on public.albums for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own albums"
  on public.albums for delete to authenticated
  using ((select auth.uid()) = user_id);

-- album_media (enforce ownership of both album and media)
create policy "Users can view own album_media"
  on public.album_media for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own album_media"
  on public.album_media for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.albums a where a.id = album_id and a.user_id = (select auth.uid()))
    and exists (select 1 from public.media m where m.id = media_id and m.user_id = (select auth.uid()))
  );

create policy "Users can delete own album_media"
  on public.album_media for delete to authenticated
  using ((select auth.uid()) = user_id);

-- favorites
create policy "Users can view own favorites"
  on public.favorites for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own favorites"
  on public.favorites for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.media m where m.id = media_id and m.user_id = (select auth.uid()))
  );

create policy "Users can delete own favorites"
  on public.favorites for delete to authenticated
  using ((select auth.uid()) = user_id);

-- upload_sessions
create policy "Users can view own upload_sessions"
  on public.upload_sessions for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own upload_sessions"
  on public.upload_sessions for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own upload_sessions"
  on public.upload_sessions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- storage_usage (read-only for client; updated by server/service role or reconcile RPC)
create policy "Users can view own storage_usage"
  on public.storage_usage for select to authenticated
  using ((select auth.uid()) = user_id);

-- deleted_media
create policy "Users can view own deleted_media"
  on public.deleted_media for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own deleted_media"
  on public.deleted_media for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own deleted_media"
  on public.deleted_media for delete to authenticated
  using ((select auth.uid()) = user_id);

-- cleanup_queue is strictly server-only (no client policies; service role bypasses RLS)
