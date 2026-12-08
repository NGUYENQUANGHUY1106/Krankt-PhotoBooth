create schema private;
revoke all on schema private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table private.admin_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.layouts (
  id text primary key,
  photo_count smallint not null unique check (photo_count in (2, 3, 4, 6)),
  aspect_w integer not null check (aspect_w > 0),
  aspect_h integer not null check (aspect_h > 0),
  enabled boolean not null default true
);

insert into public.layouts (id, photo_count, aspect_w, aspect_h) values
  ('two', 2, 2, 3), ('three', 3, 1, 3), ('four', 4, 1, 3), ('six', 6, 2, 3);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> ''),
  sort_order integer not null default 0 check (sort_order >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.frames (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  layout_id text not null references public.layouts(id) on delete restrict,
  name text not null check (btrim(name) <> ''),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_version_id uuid,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or published_version_id is not null)
);

create table public.frame_versions (
  id uuid primary key default gen_random_uuid(),
  frame_id uuid not null references public.frames(id) on delete restrict,
  version_no integer not null check (version_no > 0),
  width integer not null check (width between 1 and 4096),
  height integer not null check (height between 1 and 4096),
  background_color text not null check (background_color ~ '^#[0-9A-Fa-f]{6}$'),
  overlay_path text,
  thumbnail_path text not null,
  license_source text not null check (btrim(license_source) <> ''),
  created_at timestamptz not null default now(),
  published_at timestamptz,
  unique (frame_id, version_no),
  unique (frame_id, id),
  check (overlay_path is null or overlay_path = concat(frame_id, '/', id, '/overlay.png')),
  check (thumbnail_path = concat(frame_id, '/', id, '/thumbnail.png')
      or thumbnail_path = concat(frame_id, '/', id, '/thumbnail.jpg')
      or thumbnail_path = concat(frame_id, '/', id, '/thumbnail.webp'))
);

alter table public.frames add constraint frames_published_version
  foreign key (id, published_version_id) references public.frame_versions(frame_id, id)
  on delete restrict;

create table public.frame_slots (
  id uuid primary key default gen_random_uuid(),
  frame_version_id uuid not null references public.frame_versions(id) on delete cascade,
  slot_index integer not null check (slot_index >= 0),
  x numeric not null check (x between 0 and 1),
  y numeric not null check (y between 0 and 1),
  w numeric not null check (w > 0 and x + w <= 1),
  h numeric not null check (h > 0 and y + h <= 1),
  unique (frame_version_id, slot_index)
);

create index categories_active_order_idx on public.categories(is_active, sort_order);
create index frames_catalog_idx on public.frames(category_id, layout_id, status);
create index frames_layout_idx on public.frames(layout_id);
create index frames_creator_idx on public.frames(created_by);

create function private.new_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger auth_user_profile after insert on auth.users
for each row execute function private.new_profile();

insert into public.profiles (id) select id from auth.users on conflict do nothing;

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger categories_updated before update on public.categories
for each row execute function private.touch_updated_at();
create trigger frames_updated before update on public.frames
for each row execute function private.touch_updated_at();

create function private.guard_frame_assignment() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.published_version_id is not null and
    (new.layout_id, new.category_id) is distinct from (old.layout_id, old.category_id) then
    raise exception using errcode = '23514', message = 'Published frame assignment is immutable';
  end if;
  return new;
end;
$$;

create trigger frames_assignment before update on public.frames
for each row execute function private.guard_frame_assignment();

create function private.guard_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.published_at is not null then
    raise exception using errcode = '23514', message = 'Published frame version is immutable';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if (new.id, new.frame_id) is distinct from (old.id, old.frame_id) then
    raise exception using errcode = '23514', message = 'Frame version cannot be reassigned';
  end if;
  return new;
end;
$$;

create trigger frame_versions_immutable before update or delete on public.frame_versions
for each row execute function private.guard_version();

create function private.guard_slots() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  target uuid;
  sealed timestamptz;
begin
  if tg_op = 'UPDATE' and new.frame_version_id <> old.frame_version_id then
    raise exception using errcode = '23514', message = 'Slot cannot be reassigned';
  end if;
  target := case when tg_op = 'DELETE' then old.frame_version_id else new.frame_version_id end;
  -- Lock the version shared by slot edits and publish so validation sees a stable set.
  select published_at into sealed from public.frame_versions where id = target for update;
  if sealed is not null then
    raise exception using errcode = '23514', message = 'Published frame slots are immutable';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create trigger frame_slots_immutable before insert or update or delete on public.frame_slots
for each row execute function private.guard_slots();

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admin_memberships where user_id = (select auth.uid()));
$$;

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;

alter table public.profiles enable row level security;
alter table public.layouts enable row level security;
alter table public.categories enable row level security;
alter table public.frames enable row level security;
alter table public.frame_versions enable row level security;
alter table public.frame_slots enable row level security;
alter table private.admin_memberships enable row level security;

revoke all on public.profiles, public.layouts, public.categories,
  public.frames, public.frame_versions, public.frame_slots from public, anon, authenticated;
grant select on public.profiles, public.layouts, public.categories,
  public.frames, public.frame_versions, public.frame_slots to authenticated;
grant insert (slug, name, sort_order, is_active), update (slug, name, sort_order, is_active),
  delete on public.categories to authenticated;
grant insert (category_id, layout_id, name, slug), update (category_id, layout_id, name, slug),
  delete on public.frames to authenticated;
grant insert (id, frame_id, version_no, width, height, background_color, overlay_path, thumbnail_path, license_source),
  update (width, height, background_color, overlay_path, thumbnail_path, license_source),
  delete on public.frame_versions to authenticated;
grant insert (frame_version_id, slot_index, x, y, w, h), update (slot_index, x, y, w, h),
  delete on public.frame_slots to authenticated;

create policy own_profile on public.profiles for select to authenticated
using (id = (select auth.uid()));
create policy read_layouts on public.layouts for select to authenticated
using (enabled or (select private.is_admin()));
create policy read_categories on public.categories for select to authenticated using (is_active);
create policy manage_categories on public.categories for all to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));

create policy read_catalog_frames on public.frames for select to authenticated
using (status = 'published'
  and exists (select 1 from public.categories c where c.id = category_id and c.is_active)
  and exists (select 1 from public.layouts l where l.id = layout_id and l.enabled));
create policy admin_read_frames on public.frames for select to authenticated using ((select private.is_admin()));
create policy admin_insert_frames on public.frames for insert to authenticated with check ((select private.is_admin()));
create policy admin_update_frames on public.frames for update to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));
create policy admin_delete_draft_frames on public.frames for delete to authenticated
using ((select private.is_admin()) and status = 'draft' and published_version_id is null);

create policy read_catalog_versions on public.frame_versions for select to authenticated
using (exists (select 1 from public.frames f where f.id = frame_id and f.published_version_id = frame_versions.id));
create policy admin_read_versions on public.frame_versions for select to authenticated using ((select private.is_admin()));
create policy admin_insert_versions on public.frame_versions for insert to authenticated
with check ((select private.is_admin()) and published_at is null);
create policy admin_update_versions on public.frame_versions for update to authenticated
using ((select private.is_admin()) and published_at is null)
with check ((select private.is_admin()) and published_at is null);
create policy admin_delete_versions on public.frame_versions for delete to authenticated
using ((select private.is_admin()) and published_at is null);

create policy read_catalog_slots on public.frame_slots for select to authenticated
using (exists (select 1 from public.frame_versions v where v.id = frame_version_id));
create policy admin_manage_draft_slots on public.frame_slots for all to authenticated
using ((select private.is_admin()) and exists (
  select 1 from public.frame_versions v where v.id = frame_version_id and v.published_at is null
))
with check ((select private.is_admin()) and exists (
  select 1 from public.frame_versions v where v.id = frame_version_id and v.published_at is null
));
