insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('frame-drafts', 'frame-drafts', false, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
  ('frame-public', 'frame-public', true, 5242880, array['image/png', 'image/jpeg', 'image/webp']);

create function private.can_edit_draft_asset(asset_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin() and exists (
    select 1 from public.frame_versions v
    where v.published_at is null
      and split_part(asset_name, '/', 1) = v.frame_id::text
      and split_part(asset_name, '/', 2) = v.id::text
      and asset_name in (v.thumbnail_path, v.overlay_path)
  );
$$;

revoke all on function private.can_edit_draft_asset(text) from public, anon, authenticated;
grant execute on function private.can_edit_draft_asset(text) to authenticated;

create policy admin_read_draft_objects on storage.objects for select to authenticated
using (bucket_id = 'frame-drafts' and (select private.is_admin()));
create policy admin_insert_draft_objects on storage.objects for insert to authenticated
with check (bucket_id = 'frame-drafts' and private.can_edit_draft_asset(name));
create policy admin_update_draft_objects on storage.objects for update to authenticated
using (bucket_id = 'frame-drafts' and private.can_edit_draft_asset(name))
with check (bucket_id = 'frame-drafts' and private.can_edit_draft_asset(name));
create policy admin_delete_draft_objects on storage.objects for delete to authenticated
using (bucket_id = 'frame-drafts' and private.can_edit_draft_asset(name));

-- Public assets use Storage's public download endpoint. No client policy grants listing or writes.
create table private.frame_publish_requests (
  request_id uuid primary key,
  actor_id uuid not null,
  frame_id uuid not null,
  version_id uuid not null,
  created_at timestamptz not null default now()
);
alter table private.frame_publish_requests enable row level security;
revoke all on private.frame_publish_requests from public, anon, authenticated;

create function private.has_public_asset(asset_name text, mime_type text, max_bytes integer)
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from storage.objects o
    where o.bucket_id = 'frame-public' and o.name = asset_name
      and o.metadata->>'mimetype' = mime_type
      and case
        when o.metadata->>'size' ~ '^[1-9][0-9]{0,9}$' then (o.metadata->>'size')::bigint <= max_bytes
        else false
      end
  );
$$;
revoke all on function private.has_public_asset(text, text, integer) from public, anon, authenticated;

create function public.publish_frame(
  p_actor_id uuid,
  p_frame_id uuid,
  p_version_id uuid,
  p_request_id uuid
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  request private.frame_publish_requests%rowtype;
  frame public.frames%rowtype;
  version public.frame_versions%rowtype;
  layout public.layouts%rowtype;
  thumb_mime text;
begin
  -- B3.10 verifies the caller's JWT before passing its subject as p_actor_id.
  perform 1 from private.admin_memberships where user_id = p_actor_id for share;
  if not found then
    raise exception using errcode = '42501', message = 'Admin membership required';
  end if;
  if p_request_id is null or p_frame_id is null or p_version_id is null then
    raise exception using errcode = '22023', message = 'Missing publish input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text, 0));
  select * into request from private.frame_publish_requests where request_id = p_request_id;
  if found then
    if (request.actor_id, request.frame_id, request.version_id)
      is distinct from (p_actor_id, p_frame_id, p_version_id) then
      raise exception using errcode = '23505', message = 'Publish request key already used';
    end if;
    return request.version_id;
  end if;

  select * into frame from public.frames where id = p_frame_id for update;
  if not found or frame.status = 'archived' then
    raise exception using errcode = '22023', message = 'Frame is missing or archived';
  end if;
  select * into version from public.frame_versions
    where id = p_version_id and frame_id = p_frame_id for update;
  if not found then
    raise exception using errcode = '22023', message = 'Frame version mismatch';
  end if;
  perform 1 from public.categories where id = frame.category_id and is_active for share;
  if not found then
    raise exception using errcode = '23514', message = 'Category is inactive';
  end if;
  select * into layout from public.layouts where id = frame.layout_id and enabled for share;
  if not found or version.width::bigint * layout.aspect_h <> version.height::bigint * layout.aspect_w then
    raise exception using errcode = '23514', message = 'Layout is disabled or has the wrong aspect ratio';
  end if;
  if (select count(*) from public.frame_slots where frame_version_id = version.id) <> layout.photo_count
    or exists (select 1 from public.frame_slots where frame_version_id = version.id and slot_index >= layout.photo_count)
    or exists (
      select 1 from public.frame_slots a
      join public.frame_slots b on a.frame_version_id = b.frame_version_id and a.slot_index < b.slot_index
      where a.frame_version_id = version.id
        and a.x < b.x + b.w and b.x < a.x + a.w
        and a.y < b.y + b.h and b.y < a.y + a.h
    ) then
    raise exception using errcode = '23514', message = 'Slot count, order or overlap is invalid';
  end if;

  thumb_mime := case split_part(version.thumbnail_path, '.', 2)
    when 'png' then 'image/png'
    when 'jpg' then 'image/jpeg'
    when 'webp' then 'image/webp'
  end;
  if not private.has_public_asset(version.thumbnail_path, thumb_mime, 512000)
    or (version.overlay_path is not null and not private.has_public_asset(version.overlay_path, 'image/png', 5242880)) then
    raise exception using errcode = '23514', message = 'Approved public asset missing or invalid';
  end if;

  if version.published_at is null then
    update public.frame_versions set published_at = now() where id = version.id;
  end if;
  if frame.published_version_id is distinct from version.id or frame.status <> 'published' then
    update public.frames set published_version_id = version.id, status = 'published' where id = frame.id;
  end if;
  insert into private.frame_publish_requests (request_id, actor_id, frame_id, version_id)
    values (p_request_id, p_actor_id, frame.id, version.id);
  return version.id;
end;
$$;

revoke all on function public.publish_frame(uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.publish_frame(uuid, uuid, uuid, uuid) to service_role;
