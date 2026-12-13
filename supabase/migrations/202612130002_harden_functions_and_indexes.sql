create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create index if not exists idx_album_media_user_id on public.album_media (user_id);
create index if not exists idx_albums_cover_media_id on public.albums (cover_media_id);
create index if not exists idx_favorites_media_id on public.favorites (media_id);
create index if not exists idx_upload_sessions_media_id on public.upload_sessions (media_id);
