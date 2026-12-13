alter table public.storage_usage
  alter column quota_bytes set default 10737418240;

update public.storage_usage
set quota_bytes = 10737418240
where quota_bytes = 5368709120;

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
  values (new.id, 0, 10737418240)
  on conflict (user_id) do nothing;

  return new;
end;
$$;
