alter table public.frame_versions alter column thumbnail_path drop not null;
alter table private.frame_publish_requests add column provider text not null default 'supabase'
  check (provider in ('supabase', 'r2'));

create table public.frame_version_assets (
  frame_version_id uuid not null references public.frame_versions(id) on delete restrict,
  kind text not null check (kind in ('thumbnail', 'overlay')),
  object_key text not null unique,
  content_type text not null check (content_type in ('image/png', 'image/jpeg', 'image/webp')),
  file_size integer not null check (file_size > 0 and file_size <= case when kind = 'overlay' then 5242880 else 512000 end),
  width integer not null check (width between 1 and 4096),
  height integer not null check (height between 1 and 4096),
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  primary key (frame_version_id, kind),
  check (kind <> 'overlay' or content_type = 'image/png')
);

create table private.frame_upload_intents (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null,
  version_id uuid not null,
  frame_id uuid not null,
  kind text not null check (kind in ('thumbnail', 'overlay')),
  content_type text not null,
  expected_bytes integer not null,
  status text not null default 'reserved' check (status in ('reserved', 'verified', 'cleaning', 'cleaned')),
  asset jsonb,
  cleanup_token uuid,
  cleanup_until timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '20 minutes')
);
create index frame_upload_actor_created on private.frame_upload_intents(actor_id, created_at);
create index frame_upload_cleanup on private.frame_upload_intents(status, expires_at);

create table private.frame_r2_publish_attempts (
  request_id uuid primary key,
  actor_id uuid not null,
  frame_id uuid not null,
  version_id uuid not null,
  thumbnail_id uuid not null references private.frame_upload_intents(id),
  overlay_id uuid references private.frame_upload_intents(id),
  assets jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'committed', 'cleaning', 'cleaned')),
  lease uuid not null default gen_random_uuid(),
  lease_until timestamptz not null default (now() + interval '2 minutes'),
  created_at timestamptz not null default now()
);
create index frame_r2_attempt_version on private.frame_r2_publish_attempts(version_id, status, lease_until);
create index frame_r2_attempt_uploads on private.frame_r2_publish_attempts(thumbnail_id, overlay_id);

alter table public.frame_version_assets enable row level security;
alter table private.frame_upload_intents enable row level security;
alter table private.frame_r2_publish_attempts enable row level security;
revoke all on public.frame_version_assets, private.frame_upload_intents, private.frame_r2_publish_attempts
  from public, anon, authenticated, service_role;
grant select on public.frame_version_assets to authenticated;
create policy read_published_r2_assets on public.frame_version_assets for select to authenticated
using (exists (select 1 from public.frame_versions v where v.id = frame_version_id and v.published_at is not null));

create function private.r2_assert_admin(p_actor_id uuid) returns void
language plpgsql set search_path = '' as $$
begin
  perform 1 from private.admin_memberships where user_id = p_actor_id for share;
  if not found then raise exception using errcode = '42501', message = 'Admin membership required'; end if;
end;
$$;

create function private.r2_extension(content_type text) returns text
language sql immutable strict set search_path = '' as $$
  select case content_type when 'image/png' then 'png' when 'image/jpeg' then 'jpg' when 'image/webp' then 'webp' end;
$$;

create function private.r2_upload_json(intent private.frame_upload_intents) returns jsonb
language sql stable set search_path = '' as $$
  select to_jsonb(intent) || jsonb_build_object(
    'incoming_key', concat('drafts/incoming/', intent.frame_id, '/', intent.version_id, '/', intent.id, '.', private.r2_extension(intent.content_type)),
    'verified_key', concat('drafts/verified/', intent.frame_id, '/', intent.version_id, '/', intent.id, '.', private.r2_extension(intent.content_type))
  );
$$;

create function public.r2_reserve_upload(p_actor_id uuid, p_version_id uuid, p_kind text, p_content_type text, p_bytes integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare version public.frame_versions%rowtype; intent private.frame_upload_intents%rowtype;
begin
  perform private.r2_assert_admin(p_actor_id);
  if p_kind is null or p_kind not in ('thumbnail', 'overlay') or private.r2_extension(p_content_type) is null
    or (p_kind = 'overlay' and p_content_type <> 'image/png') or p_bytes is null or p_bytes < 1
    or p_bytes > (case when p_kind = 'overlay' then 5242880 else 512000 end) then
    raise exception using errcode = '22023', message = 'Invalid image reservation';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('kranktr2:quota', 0));
  select * into version from public.frame_versions where id = p_version_id for update;
  if not found or version.published_at is not null or version.thumbnail_path is not null or version.overlay_path is not null then
    raise exception using errcode = '22023', message = 'R2 draft version required';
  end if;
  if (select count(*) from private.frame_upload_intents where actor_id = p_actor_id and created_at > now() - interval '1 day') >= 20
    or (select count(*) from private.frame_upload_intents where actor_id = p_actor_id and status = 'reserved' and expires_at > now()) >= 5
    -- Incoming bytes and their verified copy can coexist until cleanup.
    or (select coalesce(sum(expected_bytes::bigint * 2), 0) from private.frame_upload_intents where status <> 'cleaned') + p_bytes * 2 > 104857600 then
    raise exception using errcode = 'PT429', message = 'Upload budget exceeded';
  end if;
  insert into private.frame_upload_intents(actor_id, version_id, frame_id, kind, content_type, expected_bytes)
  values (p_actor_id, version.id, version.frame_id, p_kind, p_content_type, p_bytes) returning * into intent;
  return private.r2_upload_json(intent);
end;
$$;

create function public.r2_get_upload(p_actor_id uuid, p_upload_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare intent private.frame_upload_intents%rowtype;
begin
  perform private.r2_assert_admin(p_actor_id);
  select i.* into intent from private.frame_upload_intents i join public.frame_versions v on v.id = i.version_id
    where i.id = p_upload_id and i.actor_id = p_actor_id and i.status in ('reserved', 'verified')
      and i.expires_at > now() and v.published_at is null;
  if not found then raise exception using errcode = 'PT404', message = 'Draft upload unavailable'; end if;
  return private.r2_upload_json(intent);
end;
$$;

create function private.r2_asset(p_version public.frame_versions, p_kind text, p_content_type text,
  p_bytes integer, p_width integer, p_height integer, p_sha256 text) returns jsonb
language plpgsql immutable set search_path = '' as $$
begin
  if p_kind is null or p_kind not in ('thumbnail', 'overlay') or private.r2_extension(p_content_type) is null
    or p_bytes is null or p_bytes < 1 or p_bytes > (case when p_kind = 'overlay' then 5242880 else 512000 end)
    or p_width is null or p_height is null or p_width not between 1 and 4096 or p_height not between 1 and 4096
    or p_sha256 is null or p_sha256 !~ '^[a-f0-9]{64}$' or (p_kind = 'overlay' and
      (p_content_type <> 'image/png' or (p_width, p_height) is distinct from (p_version.width, p_version.height))) then
    raise exception using errcode = '23514', message = 'Invalid asset metadata';
  end if;
  return jsonb_build_object('kind', p_kind, 'content_type', p_content_type, 'file_size', p_bytes,
    'width', p_width, 'height', p_height, 'sha256', p_sha256, 'frame_version_id', p_version.id,
    'object_key', concat(case when p_kind = 'overlay' then 'frames/' else 'thumbnails/' end,
      p_version.frame_id, '/', p_version.id, '/', p_sha256, '.', private.r2_extension(p_content_type)));
end;
$$;

create function public.r2_finalize_upload(p_actor_id uuid, p_upload_id uuid, p_bytes integer,
  p_width integer, p_height integer, p_sha256 text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare intent private.frame_upload_intents%rowtype; version public.frame_versions%rowtype; verified_asset jsonb;
begin
  perform private.r2_assert_admin(p_actor_id);
  select * into intent from private.frame_upload_intents where id = p_upload_id and actor_id = p_actor_id for update;
  if not found or intent.expires_at <= now() or intent.status not in ('reserved', 'verified') then
    raise exception using errcode = 'PT404', message = 'Draft upload unavailable';
  end if;
  select * into version from public.frame_versions where id = intent.version_id for update;
  if not found or version.published_at is not null or version.thumbnail_path is not null or version.overlay_path is not null
    or p_bytes is distinct from intent.expected_bytes then
    raise exception using errcode = '23514', message = 'Upload no longer matches draft';
  end if;
  verified_asset := private.r2_asset(version, intent.kind, intent.content_type, p_bytes, p_width, p_height, p_sha256);
  if intent.status = 'verified' and intent.asset is distinct from verified_asset then
    raise exception using errcode = '23505', message = 'Upload already finalized with different metadata';
  end if;
  if intent.status = 'reserved' then
    update private.frame_upload_intents set status = 'verified', asset = verified_asset, expires_at = now() + interval '7 days'
      where id = p_upload_id returning * into intent;
  end if;
  return private.r2_upload_json(intent);
end;
$$;

create function private.r2_publishable(p_frame_id uuid, p_version_id uuid) returns public.frame_versions
language plpgsql set search_path = '' as $$
declare frame public.frames%rowtype; version public.frame_versions%rowtype; layout public.layouts%rowtype;
begin
  select * into frame from public.frames where id = p_frame_id for update;
  if not found or frame.status = 'archived' then raise exception using errcode = '22023', message = 'Frame unavailable'; end if;
  select * into version from public.frame_versions where id = p_version_id and frame_id = p_frame_id for update;
  if not found then raise exception using errcode = '22023', message = 'Frame version mismatch'; end if;
  if version.published_at is not null or version.thumbnail_path is not null or version.overlay_path is not null then
    raise exception using errcode = '23514', message = 'R2 draft version required';
  end if;
  perform 1 from public.categories where id = frame.category_id and is_active for share;
  if not found then raise exception using errcode = '23514', message = 'Category is inactive'; end if;
  select * into layout from public.layouts where id = frame.layout_id and enabled for share;
  if not found or version.width::bigint * layout.aspect_h <> version.height::bigint * layout.aspect_w
    or (select count(*) from public.frame_slots where frame_version_id = version.id) <> layout.photo_count
    or exists (select 1 from public.frame_slots where frame_version_id = version.id and slot_index >= layout.photo_count)
    or exists (select 1 from public.frame_slots a join public.frame_slots b using (frame_version_id)
      where a.frame_version_id = version.id and a.slot_index < b.slot_index
        and a.x < b.x + b.w and b.x < a.x + a.w and a.y < b.y + b.h and b.y < a.y + a.h) then
    raise exception using errcode = '23514', message = 'Layout or slot geometry is invalid';
  end if;
  return version;
end;
$$;

create function public.r2_prepare_publish(p_actor_id uuid, p_frame_id uuid, p_version_id uuid, p_request_id uuid,
  p_thumbnail_id uuid, p_overlay_id uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  attempt private.frame_r2_publish_attempts%rowtype; previous private.frame_publish_requests%rowtype;
  version public.frame_versions%rowtype; source private.frame_upload_intents%rowtype;
  selected jsonb := '[]'; upload_id uuid;
begin
  perform private.r2_assert_admin(p_actor_id);
  if p_request_id is null or p_thumbnail_id is null or p_thumbnail_id = p_overlay_id then
    raise exception using errcode = '22023', message = 'Invalid publish request';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text, 0));
  select * into attempt from private.frame_r2_publish_attempts where request_id = p_request_id;
  if found and (attempt.actor_id, attempt.frame_id, attempt.version_id, attempt.thumbnail_id, attempt.overlay_id)
    is distinct from (p_actor_id, p_frame_id, p_version_id, p_thumbnail_id, p_overlay_id) then
    raise exception using errcode = '23505', message = 'Publish request key already used';
  end if;
  select * into previous from private.frame_publish_requests where request_id = p_request_id;
  if found then
    if previous.provider <> 'r2' or attempt.status is distinct from 'committed' then
      raise exception using errcode = '23505', message = 'Publish request key already used';
    end if;
    return jsonb_build_object('status', 'committed', 'version_id', previous.version_id);
  end if;

  version := private.r2_publishable(p_frame_id, p_version_id);
  if exists (select 1 from private.frame_r2_publish_attempts a where a.version_id = p_version_id
    and (a.status = 'cleaning' or (a.status = 'pending' and a.request_id <> p_request_id and a.lease_until > now()))) then
    raise exception using errcode = '23505', message = 'Another operation owns the version lease';
  end if;
  foreach upload_id in array array_remove(array[p_thumbnail_id, p_overlay_id], null) loop
    select * into source from private.frame_upload_intents where id = upload_id and actor_id = p_actor_id
      and version_id = p_version_id and status = 'verified' and expires_at > now();
    if not found or source.kind <> (case when upload_id = p_thumbnail_id then 'thumbnail' else 'overlay' end)
      or (source.kind = 'overlay' and ((source.asset->>'width')::integer, (source.asset->>'height')::integer)
        is distinct from (version.width, version.height)) then
      raise exception using errcode = '23514', message = 'Verified draft asset required';
    end if;
    selected := selected || jsonb_build_array(source.asset || jsonb_build_object('verified_key', private.r2_upload_json(source)->>'verified_key'));
  end loop;
  if attempt.status = 'pending' and attempt.lease_until > now() then return to_jsonb(attempt); end if;
  insert into private.frame_r2_publish_attempts(request_id, actor_id, frame_id, version_id, thumbnail_id, overlay_id, assets)
    values (p_request_id, p_actor_id, p_frame_id, p_version_id, p_thumbnail_id, p_overlay_id, selected)
    on conflict (request_id) do update set status = 'pending', lease = gen_random_uuid(), lease_until = now() + interval '2 minutes', assets = selected
    returning * into attempt;
  return to_jsonb(attempt);
end;
$$;

create function private.r2_insert_assets(p_assets jsonb) returns void
language sql set search_path = '' as $$
  insert into public.frame_version_assets(frame_version_id, kind, object_key, content_type, file_size, width, height, sha256)
  select frame_version_id, kind, object_key, content_type, file_size, width, height, sha256
    from jsonb_populate_recordset(null::public.frame_version_assets, p_assets);
$$;

create function public.r2_commit_publish(p_actor_id uuid, p_request_id uuid, p_lease uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare attempt private.frame_r2_publish_attempts%rowtype; version public.frame_versions%rowtype; previous private.frame_publish_requests%rowtype;
begin
  perform private.r2_assert_admin(p_actor_id);
  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text, 0));
  select * into attempt from private.frame_r2_publish_attempts where request_id = p_request_id and actor_id = p_actor_id;
  if not found then raise exception using errcode = 'PT404', message = 'Publish attempt unavailable'; end if;
  select * into previous from private.frame_publish_requests where request_id = p_request_id;
  if found then
    if previous.provider = 'r2' and attempt.status = 'committed' then return previous.version_id; end if;
    raise exception using errcode = '23505', message = 'Publish request key already used';
  end if;
  version := private.r2_publishable(attempt.frame_id, attempt.version_id);
  select * into attempt from private.frame_r2_publish_attempts where request_id = p_request_id for update;
  if attempt.status <> 'pending' or attempt.lease is distinct from p_lease or attempt.lease_until <= now() then
    raise exception using errcode = '23505', message = 'Publish lease expired';
  end if;
  if exists (select 1 from jsonb_array_elements(attempt.assets) a where a->>'kind' = 'overlay'
    and ((a->>'width')::integer, (a->>'height')::integer) is distinct from (version.width, version.height)) then
    raise exception using errcode = '23514', message = 'Overlay no longer matches frame';
  end if;
  perform private.r2_insert_assets(attempt.assets);
  update public.frame_versions set published_at = now() where id = version.id;
  update public.frames set published_version_id = version.id, status = 'published' where id = version.frame_id;
  insert into private.frame_publish_requests(request_id, actor_id, frame_id, version_id, provider)
    values (p_request_id, p_actor_id, version.frame_id, version.id, 'r2');
  update private.frame_r2_publish_attempts set status = 'committed' where request_id = p_request_id;
  return version.id;
end;
$$;

create function public.r2_mirror_legacy(p_version_id uuid, p_assets jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare version public.frame_versions%rowtype; item jsonb; manifest jsonb := '[]'; saved jsonb;
begin
  select * into version from public.frame_versions where id = p_version_id for update;
  if not found or version.published_at is null or version.thumbnail_path is null or jsonb_typeof(p_assets) is distinct from 'array'
    or jsonb_array_length(p_assets) <> (case when version.overlay_path is null then 1 else 2 end) then
    raise exception using errcode = '23514', message = 'Published legacy version and complete manifest required';
  end if;
  foreach item in array array(select value from jsonb_array_elements(p_assets) order by value->>'kind') loop
    if item->>'legacy_path' is null or item->>'legacy_path' is distinct from
      (case item->>'kind' when 'thumbnail' then version.thumbnail_path when 'overlay' then version.overlay_path end) then
      raise exception using errcode = '23514', message = 'Legacy path mismatch';
    end if;
    manifest := manifest || jsonb_build_array(private.r2_asset(version, item->>'kind', item->>'content_type',
      (item->>'file_size')::integer, (item->>'width')::integer, (item->>'height')::integer, item->>'sha256'));
  end loop;
  select jsonb_agg(to_jsonb(a) - 'created_at' order by a.kind) into saved
    from public.frame_version_assets a where a.frame_version_id = version.id;
  if saved is null then perform private.r2_insert_assets(manifest);
  elsif saved is distinct from manifest then raise exception using errcode = '23505', message = 'Legacy manifest already sealed'; end if;
  return version.id;
end;
$$;

create function public.r2_claim_cleanup(p_actor_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare intent private.frame_upload_intents%rowtype; attempt private.frame_r2_publish_attempts%rowtype; keys jsonb;
begin
  perform private.r2_assert_admin(p_actor_id);
  select i.* into intent from private.frame_upload_intents i where
    ((i.status in ('reserved', 'verified') and i.expires_at + interval '5 minutes' < now()) or
      (i.status = 'cleaning' and i.cleanup_until < now())) and not exists (
    select 1 from private.frame_r2_publish_attempts a where (a.thumbnail_id = i.id or a.overlay_id = i.id)
      and a.status = 'pending' and a.lease_until > now())
    order by i.expires_at limit 1 for update skip locked;
  if found then
    perform 1 from public.frame_versions where id = intent.version_id for update;
    if exists (select 1 from private.frame_r2_publish_attempts a where (a.thumbnail_id = intent.id or a.overlay_id = intent.id)
      and a.status = 'pending' and a.lease_until > now()) then return null; end if;
    update private.frame_upload_intents set status = 'cleaning', cleanup_token = gen_random_uuid(), cleanup_until = now() + interval '5 minutes'
      where id = intent.id returning * into intent;
    return jsonb_build_object('kind', 'upload', 'id', intent.id, 'token', intent.cleanup_token,
      'keys', jsonb_build_array(private.r2_upload_json(intent)->>'incoming_key', private.r2_upload_json(intent)->>'verified_key'));
  end if;

  -- Lock the version before the attempt, also used by prepare/commit.
  select a.* into attempt from private.frame_r2_publish_attempts a where
    (a.status = 'pending' and a.lease_until + interval '5 minutes' < now()) or (a.status = 'cleaning' and a.lease_until < now())
    order by a.lease_until limit 1;
  if not found then return null; end if;
  perform 1 from public.frame_versions where id = attempt.version_id for update;
  select * into attempt from private.frame_r2_publish_attempts where request_id = attempt.request_id for update;
  if not ((attempt.status = 'pending' and attempt.lease_until + interval '5 minutes' < now()) or
      (attempt.status = 'cleaning' and attempt.lease_until < now()))
    or exists (select 1 from private.frame_r2_publish_attempts a where a.version_id = attempt.version_id
      and a.request_id <> attempt.request_id and (a.status = 'cleaning' or (a.status = 'pending' and a.lease_until > now()))) then
    return null;
  end if;
  update private.frame_r2_publish_attempts set status = 'cleaning', lease = gen_random_uuid(), lease_until = now() + interval '5 minutes'
    where request_id = attempt.request_id returning * into attempt;
  select coalesce(jsonb_agg(value->>'object_key'), '[]') into keys from jsonb_array_elements(attempt.assets)
    where not exists (select 1 from public.frame_version_assets where object_key = value->>'object_key');
  return jsonb_build_object('kind', 'publish', 'id', attempt.request_id, 'token', attempt.lease, 'keys', keys);
end;
$$;

create function public.r2_finish_cleanup(p_actor_id uuid, p_kind text, p_id uuid, p_token uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform private.r2_assert_admin(p_actor_id);
  if p_kind = 'upload' then
    update private.frame_upload_intents set status = 'cleaned' where id = p_id and status = 'cleaning' and cleanup_token = p_token;
  elsif p_kind = 'publish' then
    update private.frame_r2_publish_attempts set status = 'cleaned' where request_id = p_id and status = 'cleaning' and lease = p_token;
  else
    return false;
  end if;
  return found;
end;
$$;

revoke execute on function private.r2_assert_admin(uuid), private.r2_extension(text),
  private.r2_upload_json(private.frame_upload_intents), private.r2_asset(public.frame_versions, text, text, integer, integer, integer, text),
  private.r2_publishable(uuid, uuid), private.r2_insert_assets(jsonb) from public, anon, authenticated, service_role;

revoke execute on function public.r2_reserve_upload(uuid, uuid, text, text, integer), public.r2_get_upload(uuid, uuid),
  public.r2_finalize_upload(uuid, uuid, integer, integer, integer, text), public.r2_prepare_publish(uuid, uuid, uuid, uuid, uuid, uuid),
  public.r2_commit_publish(uuid, uuid, uuid), public.r2_mirror_legacy(uuid, jsonb), public.r2_claim_cleanup(uuid),
  public.r2_finish_cleanup(uuid, text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.r2_reserve_upload(uuid, uuid, text, text, integer), public.r2_get_upload(uuid, uuid),
  public.r2_finalize_upload(uuid, uuid, integer, integer, integer, text), public.r2_prepare_publish(uuid, uuid, uuid, uuid, uuid, uuid),
  public.r2_commit_publish(uuid, uuid, uuid), public.r2_mirror_legacy(uuid, jsonb), public.r2_claim_cleanup(uuid),
  public.r2_finish_cleanup(uuid, text, uuid, uuid) to service_role;
